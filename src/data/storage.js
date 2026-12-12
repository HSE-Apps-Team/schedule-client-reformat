// localStorage can be full, blocked or hold something broken. The app should still work then,
// just without a saved copy.

export const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

export const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Nothing to do: we fetch again next time
  }
};
