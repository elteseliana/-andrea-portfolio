"use client";
import { CalendarDays, Croissant, Download, ExternalLink, Flame, HeartPulse, Hourglass, Link2, LogOut, RefreshCw, Wallet } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { clearDeviceCache } from "@/components/Providers";
import { toast } from "@/components/Toast";
import { Button, Card, Chip, PageHeader, Toggle } from "@/components/ui";
import { cycleDay, formatDay } from "@/lib/dates";
import { LINKS } from "@/lib/defaults";
import { exportCSV, exportJSON } from "@/lib/exportData";
import { useSettings } from "@/lib/db";
import { useLiveRate } from "@/lib/rate";
import { supabase } from "@/lib/supabase/client";
import type { BreadPrices } from "@/lib/types";

function Row({ title, hint, children }: { title: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-b border-white py-3.5 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="font-medium text-ink">{title}</p>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      <div className="shrink-0 sm:w-56">{children}</div>
    </div>
  );
}

function ToggleRow({ title, hint, checked, onChange }: { title: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white py-3.5 last:border-0">
      <div>
        <p className="font-medium text-ink">{title}</p>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

/** Number input that saves when you leave the field. Give it key={value} so it resets when the value changes. */
function NumberField({ value, onSave, step = 1, suffix }: { value: number; onSave: (n: number) => void; step?: number; suffix?: string }) {
  const [v, setV] = useState(String(value));
  return (
    <div className="relative">
      <input
        type="number"
        inputMode="decimal"
        step={step}
        className="field pr-10"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => {
          const n = Number(v);
          if (v !== "" && Number.isFinite(n) && n !== value) onSave(n);
          else setV(String(value));
        }}
      />
      {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-faint">{suffix}</span>}
    </div>
  );
}

const BREAD: { key: keyof BreadPrices; label: string; suffix?: string }[] = [
  { key: "plain", label: "Plain" },
  { key: "garlic", label: "Garlic" },
  { key: "rosemary_garlic", label: "Rosemary garlic" },
  { key: "cinnamon_sugar", label: "Cinnamon sugar" },
  { key: "olive", label: "Olive" },
  { key: "chocolate_chip", label: "Chocolate chip" },
  { key: "pesto", label: "Pesto" },
  { key: "seasonal", label: "Seasonal" },
  { key: "spelt_per_batch", label: "Spelt (+ per batch of 2)" },
  { key: "delivery", label: "Delivery" },
  { key: "free_delivery_min", label: "Free delivery from" },
];

export function SettingsView() {
  const { settings: s, update } = useSettings();
  const rate = useLiveRate();
  const [exporting, setExporting] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase()
      .auth.getUser()
      .then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  const cd = cycleDay(s.period_start);

  async function doExport(kind: "json" | "csv") {
    setExporting(kind);
    try {
      await (kind === "json" ? exportJSON() : exportCSV());
      toast("Export downloaded");
    } catch {
      toast("Export needs a connection — try again online");
    } finally {
      setExporting(null);
    }
  }

  async function signOut() {
    await clearDeviceCache();
    await supabase().auth.signOut();
    // Full reload (not router.push) so nothing from this session stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login";
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" emoji="🌿" subtitle="Only you can see any of this." />

      <Card tone="blush" icon={<HeartPulse size={15} />} title="Body & nutrition">
        <Row
          title="First day of last period"
          hint={cd ? `Today is cycle day ${cd} · ${cd <= 14 ? "flax + pumpkin seeds" : "evening primrose oil"}` : "Sets the seed protocol by cycle day"}
        >
          <input type="date" className="field" value={s.period_start ?? ""} onChange={(e) => update({ period_start: e.target.value || null })} />
        </Row>
        <ToggleRow
          title="Cold sore protocol"
          hint="Adds vitamin C, lysine and quercetin to the daily checklist"
          checked={s.cold_sore_protocol}
          onChange={(v) => update({ cold_sore_protocol: v })}
        />
      </Card>

      <Card tone="butter" icon={<Flame size={15} />} title="Shabbat">
        <ToggleRow
          title="Shabbat mode"
          hint="No reminders from candle-lighting until havdalah (Ra'anana times). Friday shows “Prep for Sunday”."
          checked={s.shabbat_mode}
          onChange={(v) => update({ shabbat_mode: v })}
        />
      </Card>

      <Card tone="blush" icon={<Hourglass size={15} />} title="Countdowns">
        <Row title="Race name">
          <input
            className="field"
            dir="auto"
            defaultValue={s.race_name}
            key={s.race_name}
            onBlur={(e) => e.target.value.trim() && e.target.value !== s.race_name && update({ race_name: e.target.value.trim() })}
          />
        </Row>
        <Row title="Race date">
          <input type="date" className="field" value={s.race_date ?? ""} onChange={(e) => update({ race_date: e.target.value || null })} />
        </Row>
        <Row title="Driving test date">
          <input type="date" className="field" value={s.driving_test_date ?? ""} onChange={(e) => update({ driving_test_date: e.target.value || null })} />
        </Row>
      </Card>

      <Card tone="butter" icon={<Wallet size={15} />} title="Money">
        <ToggleRow
          title="Live exchange rate"
          hint={
            s.rate_mode === "live"
              ? `1 $ = ${Number(s.usd_ils_rate).toFixed(3)} ₪${s.rate_updated_at ? ` · updated ${formatDay(s.rate_updated_at.slice(0, 10))}` : ""}`
              : "Off — using the rate you set below"
          }
          checked={s.rate_mode === "live"}
          onChange={(v) => update({ rate_mode: v ? "live" : "manual" })}
        />
        {s.rate_mode === "manual" ? (
          <Row title="₪ per $1">
            <NumberField key={String(s.usd_ils_rate)} value={Number(s.usd_ils_rate)} step={0.01} suffix="₪" onSave={(n) => update({ usd_ils_rate: n })} />
          </Row>
        ) : (
          <div className="pt-3">
            <Button size="sm" variant="soft" onClick={() => rate.refresh(true)} disabled={rate.loading}>
              <RefreshCw size={14} className={rate.loading ? "animate-spin" : ""} /> Refresh rate
            </Button>
          </div>
        )}
      </Card>

      <Card tone="butter" icon={<Croissant size={15} />} title="The Bread Club prices">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
          {BREAD.map((b) => (
            <div key={b.key}>
              <label className="label">{b.key === "seasonal" ? s.bread_prices.seasonal_name : b.label}</label>
              <NumberField
                key={String(s.bread_prices[b.key])}
                value={Number(s.bread_prices[b.key])}
                suffix="₪"
                onSave={(n) => update({ bread_prices: { ...s.bread_prices, [b.key]: n } })}
              />
            </div>
          ))}
          <div>
            <label className="label">Seasonal flavour name</label>
            <input
              className="field"
              dir="auto"
              defaultValue={s.bread_prices.seasonal_name}
              key={s.bread_prices.seasonal_name}
              onBlur={(e) =>
                e.target.value.trim() &&
                update({ bread_prices: { ...s.bread_prices, seasonal_name: e.target.value.trim() } })
              }
            />
          </div>
        </div>
      </Card>

      <Card tone="sky" icon={<CalendarDays size={15} />} title="Google Calendar">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-sky-deep shadow-sm">
            <CalendarDays size={20} />
          </div>
          <div className="text-sm">
            <p className="font-medium text-ink">{email ?? "Signed in with Google"}</p>
            <p className="mt-0.5 text-muted">
              Calendar access was granted when you signed in. Choosing your main and family calendars arrives with sync in Phase 2.
            </p>
          </div>
        </div>
      </Card>

      <Card tone="lavender" icon={<Link2 size={15} />} title="Links">
        <div className="flex flex-wrap gap-2">
          <a href={LINKS.dailyFuel} target="_blank" rel="noreferrer">
            <Chip className="min-h-9 bg-white px-3.5 text-sm text-ink shadow-sm">
              My Daily Fuel <ExternalLink size={13} />
            </Chip>
          </a>
          <a href={LINKS.breadClub} target="_blank" rel="noreferrer">
            <Chip className="min-h-9 bg-white px-3.5 text-sm text-ink shadow-sm">
              The Bread Club site <ExternalLink size={13} />
            </Chip>
          </a>
        </div>
      </Card>

      <Card tone="sage" icon={<Download size={15} />} title="Your data">
        <p className="mb-3 text-sm text-muted">Download everything in the planner.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => doExport("json")} disabled={!!exporting}>
            <Download size={16} /> {exporting === "json" ? "Preparing…" : "Export JSON"}
          </Button>
          <Button variant="soft" onClick={() => doExport("csv")} disabled={!!exporting}>
            <Download size={16} /> {exporting === "csv" ? "Preparing…" : "Export CSV (zip)"}
          </Button>
        </div>
      </Card>

      <div className="flex justify-center pt-2">
        <Button variant="danger" onClick={signOut}>
          <LogOut size={16} /> Sign out
        </Button>
      </div>
    </div>
  );
}
