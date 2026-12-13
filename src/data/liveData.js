import { getLiveData, getLiveVersion } from "../api/api";
import { load, save } from "./storage";

// One shared copy of the schedule, announcement, break clock and weather, for every component.
// Components read it with useLiveData. This file is the only place that fetches it.
//
// - The last response is saved in localStorage, so a reload shows it instantly.
// - Every 15 minutes, while the tab is visible, it asks the API for the current version. It only
//   downloads the data again if the version changed. Either way a check is usually 1 request.
// - Nothing is fetched while the tab is hidden.

const STORAGE_KEY = "liveData";
const SECOND = 1000;
const MINUTE = 60 * SECOND;

export const POLL_INTERVAL = 15 * MINUTE;
export const POLL_JITTER = MINUTE; // up to this much is added, so tabs don't all check at once
export const RECENT = MINUTE; // on load or on return, skip the check if the last was this recent
export const RETRY_INTERVAL = 30 * SECOND; // after a failure with nothing to show yet
export const WEATHER_MAX_AGE = 30 * MINUTE; // the version doesn't cover weather, so refetch by age

// The API works out "today" in UTC, so compare its date with the UTC date
const serverToday = () => new Date().toISOString().slice(0, 10);

let state = { data: null, error: null };
let fetchedAt = 0; // when the full data was last downloaded
let checkedAt = 0; // when we last asked the API anything, successful or not
let timer = null;
let checking = false;
let started = false;
const listeners = new Set();

const setState = (next) => {
  state = next;
  listeners.forEach((listener) => listener());
};

const persist = () => save(STORAGE_KEY, { data: state.data, fetchedAt, checkedAt });

const fetchAll = async (version) => {
  const { data } = await getLiveData(version);
  if (!data?.schedule) throw new Error("Unexpected response from the API");
  fetchedAt = Date.now();
  // Cached responses can arrive out of order. Never replace newer data with older.
  const isOlder = state.data && data.checkedAt < state.data.checkedAt;
  setState({ data: isOlder ? state.data : data, error: null });
};

const check = async () => {
  if (checking) return;
  checking = true;
  clearTimeout(timer);
  checkedAt = Date.now();

  try {
    const current = state.data;
    const needsAll =
      !current ||
      current.date !== serverToday() ||
      Date.now() - fetchedAt > WEATHER_MAX_AGE;

    if (needsAll) {
      await fetchAll();
    } else {
      const { data: latest } = await getLiveVersion();
      const isNewer = latest.checkedAt > current.checkedAt;
      if (isNewer && latest.version !== current.version) await fetchAll(latest.version);
    }
    persist();
  } catch (error) {
    console.error("Failed to check for updates:", error);
    // With data on screen, keep showing it and try again at the next check
    if (!state.data) setState({ data: null, error });
  } finally {
    checking = false;
    schedule();
  }
};

// Set the timer for the next check. Does nothing while the tab is hidden.
const schedule = () => {
  clearTimeout(timer);
  if (document.hidden) return;
  const interval = state.data ? POLL_INTERVAL : RETRY_INTERVAL;
  const jitter = Math.random() * (state.data ? POLL_JITTER : RETRY_INTERVAL);
  timer = setTimeout(check, interval + jitter);
};

// Check now, unless we did so in the last minute
const checkIfDue = () => {
  const age = Date.now() - checkedAt;
  const isRecent = age >= 0 && age < RECENT; // a negative age means the device clock changed
  if (state.data && isRecent) schedule();
  else check();
};

const onVisibilityChange = () => {
  if (document.hidden) clearTimeout(timer);
  else checkIfDue();
};

const start = () => {
  started = true;
  const saved = load(STORAGE_KEY);
  // Yesterday's schedule is worse than a loading spinner, so only use today's copy
  if (saved?.data?.schedule && saved.data.date === serverToday()) {
    state = { data: saved.data, error: null };
    fetchedAt = saved.fetchedAt;
    checkedAt = saved.checkedAt;
  }
  document.addEventListener("visibilitychange", onVisibilityChange);
  if (!document.hidden) checkIfDue();
};

export const subscribe = (listener) => {
  listeners.add(listener);
  if (!started) start();
  return () => listeners.delete(listener);
};

export const getSnapshot = () => state;
