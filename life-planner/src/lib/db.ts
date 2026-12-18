"use client";
/**
 * Tiny offline-first data layer on top of Supabase + TanStack Query.
 * - Reads are cached on the device (IndexedDB) so pages open instantly, even offline.
 * - Writes update the screen immediately; if you're offline they wait and sync later.
 * - New rows get their id on the device (crypto.randomUUID) so that works offline too.
 */
import {
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { supabase } from "./supabase/client";
import { DEFAULT_SETTINGS } from "./defaults";
import type { Settings } from "./types";

type Row = Record<string, unknown> & { id?: string };
export type Filter = {
  eq?: Record<string, string | number | boolean | null>;
  order?: { column: string; ascending?: boolean }[];
};
type Op =
  | { table: string; op: "insert"; rows: Row[] }
  | { table: string; op: "update"; rows: Row[] }
  | { table: string; op: "upsert"; rows: Row[] }
  | { table: string; op: "delete"; ids: string[] };

const PK: Record<string, string> = { settings: "user_id" };
const pk = (table: string) => PK[table] ?? "id";

async function runOp(v: Op) {
  const db = supabase();
  if (v.op === "insert") {
    // ignoreDuplicates: a queued insert that is retried after it already landed does no harm.
    const { error } = await db.from(v.table).upsert(v.rows, { onConflict: pk(v.table), ignoreDuplicates: true });
    if (error) throw error;
  } else if (v.op === "update") {
    // A patch only touches the columns it names (an upsert would need every required column).
    for (const row of v.rows) {
      const { [pk(v.table)]: id, ...patch } = row;
      const { error } = await db.from(v.table).update(patch).eq(pk(v.table), id as string);
      if (error) throw error;
    }
  } else if (v.op === "upsert") {
    const { error } = await db.from(v.table).upsert(v.rows, { onConflict: pk(v.table) });
    if (error) throw error;
  } else {
    const { error } = await db.from(v.table).delete().in(pk(v.table), v.ids);
    if (error) throw error;
  }
}

export function makeQueryClient() {
  const qc = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 1000 * 60 * 60 * 24 * 7, // keep a week on the device
        refetchOnWindowFocus: true,
        retry: 2,
      },
      mutations: { retry: 3 },
    },
  });
  // Defaults let writes that were queued offline resume after the app is reopened.
  qc.setMutationDefaults(["db"], { mutationFn: (v: Op) => runOp(v) });
  return qc;
}

export const rowsKey = (table: string, filter?: Filter): QueryKey => ["rows", table, filter ?? {}];

export function useRows<T>(table: string, filter?: Filter) {
  return useQuery({
    queryKey: rowsKey(table, filter),
    queryFn: async () => {
      let q = supabase().from(table).select("*");
      for (const [col, val] of Object.entries(filter?.eq ?? {})) {
        q = val === null ? q.is(col, null) : q.eq(col, val);
      }
      for (const o of filter?.order ?? [{ column: "created_at", ascending: true }]) {
        q = q.order(o.column, { ascending: o.ascending ?? true, nullsFirst: false });
      }
      const { data, error } = await q;
      if (error) throw error;
      return data as T[];
    },
  });
}

function matches(row: Row, filter: Filter | undefined) {
  return Object.entries(filter?.eq ?? {}).every(([k, v]) => (row[k] ?? null) === v);
}

/** Apply a write to every cached list of this table, so the screen updates instantly. */
function applyLocally(qc: QueryClient, v: Op) {
  const key = pk(v.table);
  qc.getQueryCache()
    .findAll({ queryKey: ["rows", v.table] })
    .forEach((query) => {
      const filter = query.queryKey[2] as Filter | undefined;
      qc.setQueryData<Row[]>(query.queryKey, (old) => {
        if (!old) return old;
        if (v.op === "delete") return old.filter((r) => !v.ids.includes(String(r[key])));
        let next = [...old];
        for (const row of v.rows) {
          const i = next.findIndex((r) => r[key] === row[key] || (v.table === "settings" && next.length === 1));
          const merged = i >= 0 ? { ...next[i], ...row } : row;
          if (i >= 0) {
            next = matches(merged, filter) ? next.map((r, j) => (j === i ? merged : r)) : next.filter((_, j) => j !== i);
          } else if (matches(merged, filter)) {
            next.push({ created_at: new Date().toISOString(), ...merged });
          }
        }
        return next;
      });
    });
}

/** Save / delete rows of a table. Every write is optimistic and offline-safe. */
export function useSave<T extends Row = Row>(table: string) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationKey: ["db", table],
    // One queue for every write, so an offline "add" always lands before its later "edit".
    scope: { id: "db" },
    mutationFn: runOp,
    onMutate: async (v: Op) => {
      await qc.cancelQueries({ queryKey: ["rows", v.table] });
      applyLocally(qc, v);
    },
    onError: (_e, v) => qc.invalidateQueries({ queryKey: ["rows", v.table] }),
    onSettled: (_d, _e, v) => {
      if (qc.isMutating({ mutationKey: ["db", v.table] }) <= 1) {
        qc.invalidateQueries({ queryKey: ["rows", v.table] });
      }
    },
  });

  return {
    /**
     * Rows without an id are added (they get a fresh id); rows with an id are edits to existing rows.
     * Returns the saved rows.
     */
    save: (rows: Partial<T> | Partial<T>[]) => {
      const list = (Array.isArray(rows) ? rows : [rows]) as Row[];
      if (table === "settings") {
        m.mutate({ table, op: "upsert", rows: list });
        return list as T[];
      }
      const added = list.filter((r) => !r.id).map((r) => ({ ...r, id: crypto.randomUUID() }));
      const edits = list.filter((r) => r.id);
      if (added.length) m.mutate({ table, op: "insert", rows: added });
      if (edits.length) m.mutate({ table, op: "update", rows: edits });
      return [...added, ...edits] as T[];
    },
    /** Put back rows that were just deleted (for Undo). */
    restore: (rows: Partial<T>[]) => m.mutate({ table, op: "insert", rows: rows as Row[] }),
    remove: (ids: string | string[]) =>
      m.mutate({ table, op: "delete", ids: Array.isArray(ids) ? ids : [ids] }),
    pending: m.isPending,
    error: m.error,
  };
}

/** Your settings row, with sensible defaults until it exists. */
export function useSettings() {
  const q = useRows<Settings>("settings", { order: [] });
  const { save } = useSave<Settings>("settings");
  const row = q.data?.[0];
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    ...(row ?? {}),
    bread_prices: { ...DEFAULT_SETTINGS.bread_prices, ...(row?.bread_prices ?? {}) },
  };
  return {
    settings,
    loading: q.isLoading,
    update: (patch: Partial<Settings>) => save(patch),
  };
}
