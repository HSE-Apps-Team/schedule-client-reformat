import axios from "axios";

// Set in .env. No trailing slash.
const url = process.env.REACT_APP_API_URL;

// Give up on a request that hangs, so it can't block later update checks
const TIMEOUT = 20000;

// Don't call these straight from a component, or every component makes its own request.
// Use useLiveData (schedule, announcement, break clock, weather) or useCalendar instead.

// Everything except the calendar, in one request. Pass the version when fetching a change,
// so the API's cache can't answer with the copy from before it.
export const getLiveData = (version) => {
  return axios.get(`${url}/sync`, { params: { v: version }, timeout: TIMEOUT });
};

// Only the version, to check whether anything changed
export const getLiveVersion = () => {
  return axios.get(`${url}/sync/version`, { timeout: TIMEOUT });
};

// Day types, events and event types for a date range (YYYY-MM-DD), in one request
export const getCalendarRange = (start, end) => {
  return axios.get(`${url}/sync/calendar`, { params: { start, end }, timeout: TIMEOUT });
};

// List of official calendar images
export const getCalendar2 = () => {
  return axios.get(`${url}/announcements/calendar2`);
};

// Only used by the deprecated lunch view
export const getLunch = () => {
  return axios.get(`${url}/schedules/lunch`);
};
