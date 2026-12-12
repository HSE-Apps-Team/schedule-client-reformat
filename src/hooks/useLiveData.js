import { useMemo, useSyncExternalStore } from "react";
import { getSnapshot, subscribe } from "../data/liveData";

// The shared schedule, announcement, break clock and weather. Use it in as many components as
// you like: they all read the same copy, and it never causes an extra request.
// Every value is null until the first response arrives.
export const useLiveData = () => {
  const { data, error } = useSyncExternalStore(subscribe, getSnapshot);
  return {
    schedule: data?.schedule ?? null, // { data, type }
    announcement: data?.announcement ?? null, // {} if there is none today
    breakClock: data?.breakClock ?? null, // { Start_Date, End_Date, title }
    weather: data?.weather ?? null,
    error,
  };
};

// Hourly forecast starting from the current hour, or null if there is none.
export const useForecast = () => {
  const { weather } = useLiveData();
  return useMemo(() => {
    const periods = weather?.properties?.periods;
    if (!periods) return null;
    // The saved copy can be up to half an hour old, so drop hours that ended since
    const current = periods.filter((period) => !(new Date(period.endTime) <= new Date()));
    return current.length > 0 ? current : null;
  }, [weather]);
};
