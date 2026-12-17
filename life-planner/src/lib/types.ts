export type Category = "school" | "training" | "business" | "people" | "rest";

export type BreadPrices = {
  plain: number;
  garlic: number;
  rosemary_garlic: number;
  cinnamon_sugar: number;
  olive: number;
  chocolate_chip: number;
  pesto: number;
  seasonal: number;
  seasonal_name: string;
  spelt_per_batch: number;
  delivery: number;
  free_delivery_min: number;
};

export type Settings = {
  user_id?: string;
  period_start: string | null;
  cold_sore_protocol: boolean;
  shabbat_mode: boolean;
  race_name: string;
  race_date: string | null;
  driving_test_date: string | null;
  rate_mode: "live" | "manual";
  usd_ils_rate: number;
  rate_updated_at: string | null;
  bread_prices: BreadPrices;
  calendars: Record<string, unknown>;
};

export type Project = {
  id: string;
  name: string;
  color: string | null;
  archived: boolean;
  created_at?: string;
};

export type Task = {
  id: string;
  title: string;
  notes: string | null;
  date: string | null;
  start_time: string | null;
  duration_min: number;
  project_id: string | null;
  category: Category | null;
  priority: boolean;
  done: boolean;
  done_at: string | null;
  on_calendar: boolean;
  gcal_event_id: string | null;
  sort: number;
  created_at?: string;
};

export type InboxItem = {
  id: string;
  text: string;
  parsed_title: string | null;
  parsed_date: string | null;
  parsed_time: string | null;
  created_at: string;
};
