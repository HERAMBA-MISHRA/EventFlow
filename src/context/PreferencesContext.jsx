import React, { createContext, useContext, useLayoutEffect, useState } from 'react';
import { applyPreferences, defaults, normalizePreferences, readPreferences, savePreferences, textSizes, themes } from './preferences';
import { Button } from '../components/ui/Button';

const PreferencesContext = createContext(null);
const labels = { light: 'Light', dark: 'Dark', system: 'System', small: 'Small', default: 'Default', large: 'Large', 'extra-large': 'Extra Large' };

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(readPreferences);
  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => applyPreferences(preferences, system.matches);
    apply();
    if (preferences.theme === 'system') system.addEventListener('change', apply);
    return () => system.removeEventListener('change', apply);
  }, [preferences]);

  function update(value) {
    const next = normalizePreferences(value);
    savePreferences(next);
    setPreferences(next);
  }

  return <PreferencesContext.Provider value={{ preferences, update }}>{children}</PreferencesContext.Provider>;
}

export function PreferencesForm() {
  const { preferences, update } = useContext(PreferencesContext);
  const select = 'mt-1 block rounded-xl border bg-brand-surface px-3 py-2';
  return <div className="space-y-4">
    <label className="block">Appearance
      <select className={select} value={preferences.theme} onChange={(event) => update({ ...preferences, theme: event.target.value })}>
        {themes.map((theme) => <option key={theme} value={theme}>{labels[theme]}</option>)}
      </select>
    </label>
    <label className="block">Text size
      <select className={select} value={preferences.textSize} onChange={(event) => update({ ...preferences, textSize: event.target.value })}>
        {textSizes.map((size) => <option key={size} value={size}>{labels[size]}</option>)}
      </select>
    </label>
    <p>Language · English</p>
    <Button variant="secondary" onClick={() => update(defaults)}>Reset appearance and text size</Button>
  </div>;
}
