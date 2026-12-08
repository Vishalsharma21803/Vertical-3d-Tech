import { useCallback, useEffect, useState } from 'react';

export type StudioTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'canopy_studio_theme_v1';

function readInitialTheme(): StudioTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage read failures in restricted iframe sandboxes
  }
  return 'light';
}

export function useTheme(): {
  readonly theme: StudioTheme;
  readonly toggleTheme: () => void;
} {
  const [theme, setTheme] = useState<StudioTheme>(readInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write failures
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  return { theme, toggleTheme };
}
