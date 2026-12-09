import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';
const KEY = 'nl-theme';

/** Light is always the default. Dark only when the visitor switches it on. The device setting is ignored. */
export function readTheme(): Theme {
  try {
    return window.localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyTheme(t: Theme) {
  const root = document.documentElement;
  root.classList.toggle('theme-dark', t === 'dark');
  root.style.colorScheme = t;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', t);
}

export function setTheme(t: Theme) {
  try {
    if (t === 'dark') window.localStorage.setItem(KEY, 'dark');
    else window.localStorage.removeItem(KEY);
  } catch { /* storage blocked: theme lasts for this visit only */ }
  applyTheme(t);
  window.dispatchEvent(new CustomEvent('nl-theme'));
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, set] = useState<Theme>('light');
  useEffect(() => {
    const sync = () => set(document.documentElement.classList.contains('theme-dark') ? 'dark' : 'light');
    sync();
    window.addEventListener('nl-theme', sync);
    return () => window.removeEventListener('nl-theme', sync);
  }, []);
  return [theme, setTheme];
}
