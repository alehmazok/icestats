import { useEffect, useState } from 'react';

const KEY = 'theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');

// mode: 'auto' | 'light' | 'dark'; resolved: 'light' | 'dark'
export function useTheme() {
  const [mode, setMode] = useState(() => localStorage.getItem(KEY) ?? 'auto');
  const [systemDark, setSystemDark] = useState(media.matches);

  useEffect(() => {
    const onChange = (e) => setSystemDark(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolved = mode === 'auto' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    if (mode === 'auto') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, mode);
  }, [mode, resolved]);

  return { mode, setMode, resolved };
}
