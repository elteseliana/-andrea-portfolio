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
  gcal_etag?: string | null;
  gcal_sig?: string | null;
  updated_at?: string;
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

/** Which Google calendars the planner uses (stored in settings.calendars). */
export type CalendarPrefs = {
  /** The one calendar the app may write to. "primary" = your main Google calendar. */
  main?: string;
  /** Your family's "Eliana" calendar — read only, never written to. */
  family?: string | null;
  /** Extra calendars to show (read only). */
  extra?: string[];
};

/** A Google Calendar event, as the planner shows it. */
export type CalEvent = {
  id: string;
  calendarId: string;
  title: string;
  date: string; // YYYY-MM-DD (Israel time)
  endDate: string; // last day it covers
  start: string | null; // "HH:MM", null when all-day
  end: string | null;
  allDay: boolean;
  location: string | null;
  link: string | null;
  /** The series id for recurring events, else the event id. Used for your colour choice. */
  seriesKey: string;
  recurring: boolean;
  /** Set when the planner created this event for one of your tasks. */
  taskId: string | null;
  /** True when the app must not change it (family calendar, extra calendars, anything it didn't create). */
  readOnly: boolean;
  source: "main" | "family" | "extra";
  colorId: string | null;
};

export type WeeklyReview = {
  id: string;
  week_start: string;
  wins: string | null;
  hard: string | null;
  focus: string | null;
  completed: boolean;
};

export type EventCategory = { id: string; key: string; category: Category };
