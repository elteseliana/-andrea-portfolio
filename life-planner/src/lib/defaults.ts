import type { BreadPrices, Settings } from "./types";

export const DEFAULT_BREAD_PRICES: BreadPrices = {
  plain: 35,
  garlic: 42,
  rosemary_garlic: 44,
  cinnamon_sugar: 42,
  olive: 44,
  chocolate_chip: 44,
  pesto: 50,
  seasonal: 45,
  seasonal_name: "Seasonal",
  spelt_per_batch: 17,
  delivery: 5,
  free_delivery_min: 100,
};

export const DEFAULT_SETTINGS: Settings = {
  period_start: null,
  cold_sore_protocol: false,
  shabbat_mode: true,
  race_name: "Half marathon",
  race_date: null,
  driving_test_date: null,
  rate_mode: "live",
  usd_ils_rate: 3.6,
  rate_updated_at: null,
  bread_prices: DEFAULT_BREAD_PRICES,
  calendars: {},
};

export const LINKS = {
  dailyFuel: "https://claude.ai/artifact/4gj7z8J3QR7114zY2JKchf",
  breadClub: "https://thebreadclub.github.io",
};

/** Every table that holds your data — used by Export. Later phases add to this list. */
export const USER_TABLES = [
  "settings",
  "projects",
  "tasks",
  "inbox_items",
  "event_categories",
  "weekly_reviews",
] as const;
