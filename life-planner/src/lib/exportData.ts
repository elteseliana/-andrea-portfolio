"use client";
import JSZip from "jszip";
import { USER_TABLES } from "./defaults";
import { supabase } from "./supabase/client";
import { todayISO } from "./dates";

async function fetchAll() {
  const out: Record<string, Record<string, unknown>[]> = {};
  for (const t of USER_TABLES) {
    const { data, error } = await supabase().from(t).select("*");
    if (error) throw error;
    out[t] = data ?? [];
  }
  return out;
}

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const cell = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
}

export async function exportJSON() {
  const data = await fetchAll();
  download(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `life-planner-${todayISO()}.json`);
}

export async function exportCSV() {
  const data = await fetchAll();
  const zip = new JSZip();
  // BOM so Excel opens Hebrew correctly
  for (const [table, rows] of Object.entries(data)) zip.file(`${table}.csv`, "\uFEFF" + toCSV(rows));
  download(await zip.generateAsync({ type: "blob" }), `life-planner-${todayISO()}-csv.zip`);
}
