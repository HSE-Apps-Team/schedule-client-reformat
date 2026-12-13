// The rules that keep the number of API requests down. Run with: npm test
import { getLiveData, getLiveVersion } from "../api/api";

jest.mock("../api/api", () => ({ getLiveData: jest.fn(), getLiveVersion: jest.fn() }));

const MINUTE = 60 * 1000;
const NEXT_CHECK = 16 * MINUTE; // the poll interval plus the most jitter
const START = new Date("2026-12-11T15:00:00Z");

let hidden;
let addListener;
let server; // what the fake API currently holds

const requests = () => getLiveData.mock.calls.length + getLiveVersion.mock.calls.length;
const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};
const advance = async (ms) => {
  // In small steps, so each response arrives before the next timer fires
  for (let t = 0; t < ms; t += 10000) {
    jest.advanceTimersByTime(Math.min(10000, ms - t));
    await flush();
  }
};
const setHidden = async (value) => {
  hidden = value;
  document.dispatchEvent(new Event("visibilitychange"));
  await flush();
};

// Each call is a fresh page load
const openPage = async () => {
  let store;
  jest.isolateModules(() => {
    store = require("./liveData");
  });
  const listener = jest.fn();
  store.subscribe(listener);
  store.subscribe(jest.fn()); // a second component must not add requests
  await flush();
  return { store, listener };
};

beforeEach(() => {
  jest.useFakeTimers("modern");
  jest.setSystemTime(START);
  jest.spyOn(console, "error").mockImplementation(() => {});
  localStorage.clear();
  addListener = jest.spyOn(document, "addEventListener");
  hidden = false;
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  server = { version: "v1" };
  const base = () => ({
    version: server.version,
    date: new Date().toISOString().slice(0, 10),
    checkedAt: server.checkedAt ?? Date.now(),
  });
  getLiveData.mockReset().mockImplementation(async () => ({ data: { ...base(), schedule: { type: server.version } } }));
  getLiveVersion.mockReset().mockImplementation(async () => ({ data: base() }));
});

afterEach(async () => {
  // Close the pages this test opened, so they can't make requests during the next one
  await setHidden(true);
  addListener.mock.calls.forEach((args) => document.removeEventListener(...args));
  addListener.mockRestore();
  jest.useRealTimers();
});

test("loads everything in one request, however many components use it", async () => {
  const { store } = await openPage();
  expect(requests()).toBe(1);
  expect(store.getSnapshot().data.version).toBe("v1");
});

test("makes at most 4 checks in an hour", async () => {
  await openPage();
  await advance(60 * MINUTE);
  expect(requests()).toBeGreaterThanOrEqual(3);
  expect(requests()).toBeLessThanOrEqual(5); // the first load plus 4
});

test("makes no requests while hidden, then checks once on return", async () => {
  await openPage();
  await setHidden(true);
  await advance(60 * MINUTE);
  expect(requests()).toBe(1);
  await setHidden(false);
  expect(requests()).toBe(2);
});

test("doesn't check on return if the last check was under a minute ago", async () => {
  await openPage();
  await advance(30 * 1000);
  await setHidden(true);
  await setHidden(false);
  expect(requests()).toBe(1);
});

test("doesn't download the data again if the version hasn't changed", async () => {
  await openPage();
  await advance(NEXT_CHECK);
  expect(getLiveVersion).toHaveBeenCalledTimes(1);
  expect(getLiveData).toHaveBeenCalledTimes(1);
});

// One check only: the one after that is past WEATHER_MAX_AGE, which downloads everything anyway
test("downloads the data again when the version changes", async () => {
  const { store } = await openPage();
  server.version = "v2";
  await advance(NEXT_CHECK);
  expect(getLiveData).toHaveBeenLastCalledWith("v2");
  expect(store.getSnapshot().data.version).toBe("v2");
});

test("ignores a cached version older than the data it has", async () => {
  const { store } = await openPage();
  server = { version: "v0", checkedAt: START.getTime() - MINUTE };
  await advance(NEXT_CHECK);
  expect(getLiveData).toHaveBeenCalledTimes(1);
  expect(store.getSnapshot().data.version).toBe("v1");
});

test("shows the saved copy on reload without a request if it is fresh", async () => {
  await openPage();
  await advance(30 * 1000);
  const { store } = await openPage();
  expect(store.getSnapshot().data.version).toBe("v1");
  expect(requests()).toBe(1);
});

test("doesn't show yesterday's saved copy", async () => {
  await openPage();
  await setHidden(true);
  jest.setSystemTime(new Date("2026-12-12T15:00:00Z"));
  hidden = false;
  getLiveData.mockImplementation(() => new Promise(() => {})); // never answers
  const { store } = await openPage();
  expect(store.getSnapshot().data).toBeNull();
});

test("keeps showing the data if a check fails", async () => {
  const { store } = await openPage();
  getLiveVersion.mockRejectedValue(new Error("offline"));
  await advance(NEXT_CHECK);
  expect(store.getSnapshot()).toMatchObject({ data: { version: "v1" }, error: null });
});

test("retries sooner if the first load fails", async () => {
  getLiveData.mockRejectedValueOnce(new Error("offline"));
  const { store } = await openPage();
  expect(store.getSnapshot().error).toBeTruthy();
  await advance(MINUTE);
  expect(store.getSnapshot()).toMatchObject({ data: { version: "v1" }, error: null });
});
