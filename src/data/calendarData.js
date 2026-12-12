import { getCalendarRange } from "../api/api";
import { load, save } from "./storage";

// Calendar data rarely changes, so each month is kept for an hour. It's only requested when the
// calendar view is open.

const STORAGE_KEY = "calendarData";
export const CALENDAR_MAX_AGE = 60 * 60 * 1000;

const pending = {}; // requests in progress, so two callers share one

const isFresh = (entry) => {
  const age = Date.now() - entry?.fetchedAt;
  return age >= 0 && age < CALENDAR_MAX_AGE;
};

// Returns { dayCache, events, eventTypes }
export const loadCalendar = async (start, end) => {
  const key = `${start}_${end}`;
  const saved = load(STORAGE_KEY)?.[key];
  if (isFresh(saved)) return saved.data;

  if (!pending[key]) {
    pending[key] = getCalendarRange(start, end)
      .then(({ data }) => {
        // Drop expired months so the saved copy doesn't keep growing
        const fresh = Object.entries(load(STORAGE_KEY) || {}).filter(([, entry]) => isFresh(entry));
        save(STORAGE_KEY, { ...Object.fromEntries(fresh), [key]: { data, fetchedAt: Date.now() } });
        return data;
      })
      .finally(() => delete pending[key]);
  }

  try {
    return await pending[key];
  } catch (error) {
    if (saved) return saved.data; // an old copy beats an empty calendar
    throw error;
  }
};
