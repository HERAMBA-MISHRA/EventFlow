const key = 'eventflow.preferences';
export const defaults = Object.freeze({ theme: 'system', textSize: 'default' });
export const themes = ['light', 'dark', 'system'];
export const textSizes = ['small', 'default', 'large', 'extra-large'];

export function normalizePreferences(value) {
  return {
    theme: themes.includes(value?.theme) ? value.theme : defaults.theme,
    textSize: textSizes.includes(value?.textSize) ? value.textSize : defaults.textSize,
  };
}

export function readPreferences() {
  try { return normalizePreferences(JSON.parse(localStorage.getItem(key))); }
  catch { return defaults; }
}

export function savePreferences(value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The current tab still applies preferences when storage is unavailable. */ }
}

export function applyPreferences(value, systemDark) {
  const root = document.documentElement;
  root.dataset.theme = value.theme === 'system' ? (systemDark ? 'dark' : 'light') : value.theme;
  root.dataset.textSize = value.textSize;
}
