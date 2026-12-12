import { useEffect, useState } from "react";
import { loadCalendar } from "../data/calendarData";

const toDateString = (date) => date.toISOString().slice(0, 10);

const EMPTY = { dayCache: [], events: [], eventTypes: [] };

// Day types, events and event types for the 6-week grid around a month.
// start and end are the YYYY-MM-DD range that the returned data covers.
export const useCalendar = (year, month) => {
  const [calendar, setCalendar] = useState({ ...EMPTY, start: null, end: null });

  useEffect(() => {
    // The full grid, including the days shown from the previous and next month
    const firstDay = new Date(year, month, 1).getDay();
    const start = toDateString(new Date(year, month, 1 - firstDay));
    const end = toDateString(new Date(year, month, 42 - firstDay));

    let cancelled = false; // ignore a slow response after moving to another month
    loadCalendar(start, end)
      .then((data) => {
        if (!cancelled) setCalendar({ ...data, start, end });
      })
      .catch((error) => {
        console.error("Failed to load calendar:", error);
        if (!cancelled) setCalendar({ ...EMPTY, start, end });
      });
    return () => {
      cancelled = true;
    };
  }, [year, month]);

  return calendar;
};
