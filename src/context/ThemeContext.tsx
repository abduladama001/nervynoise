import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ReadingSize = 'compact' | 'standard' | 'large';
export type ReadingMeasure = 'classic' | 'wide';

interface ReaderPreferences {
  readingSize: ReadingSize;
  readingMeasure: ReadingMeasure;
  reduceMotion: boolean;
}

interface ThemeContextValue {
  theme: ThemeMode;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
  readingSize: ReadingSize;
  setReadingSize: (size: ReadingSize) => void;
  readingMeasure: ReadingMeasure;
  setReadingMeasure: (measure: ReadingMeasure) => void;
  reduceMotion: boolean;
  setReduceMotion: (val: boolean) => void;
  resetPreferences: () => void;
}

const DEFAULT_PREFS: ReaderPreferences = {
  readingSize: 'standard',
  readingMeasure: 'classic',
  reduceMotion: false,
};

const PROSE_SIZE_MAP: Record<ReadingSize, string> = {
  compact: '1rem',
  standard: '1.125rem',
  large: '1.25rem',
};

const PROSE_MEASURE_MAP: Record<ReadingMeasure, string> = {
  classic: '65ch',
  wide: '76ch',
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getSystemTheme(): ThemeMode {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() => {
    try {
      const saved = window.localStorage.getItem('nn-theme');
      if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    } catch {
      // ignore storage failure
    }
    return 'light';
  });

  const [systemTheme, setSystemTheme] = useState<ThemeMode>(getSystemTheme);

  const [prefs, setPrefs] = useState<ReaderPreferences>(() => {
    try {
      const raw = window.localStorage.getItem('nn-reader-prefs');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ReaderPreferences>;
        return {
          readingSize:
            parsed.readingSize === 'compact' ||
            parsed.readingSize === 'standard' ||
            parsed.readingSize === 'large'
              ? parsed.readingSize
              : DEFAULT_PREFS.readingSize,
          readingMeasure:
            parsed.readingMeasure === 'classic' || parsed.readingMeasure === 'wide'
              ? parsed.readingMeasure
              : DEFAULT_PREFS.readingMeasure,
          reduceMotion: Boolean(parsed.reduceMotion),
        };
      }
    } catch {
      // ignore storage failure
    }
    return DEFAULT_PREFS;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemTheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const theme: ThemeMode = themePreference === 'system' ? systemTheme : themePreference;

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#071716' : '#E4ECE9');
    }
    try {
      window.localStorage.setItem('nn-theme', themePreference);
    } catch {
      // ignore
    }
  }, [theme, themePreference]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--nn-prose-size', PROSE_SIZE_MAP[prefs.readingSize]);
    root.style.setProperty('--nn-prose-measure', PROSE_MEASURE_MAP[prefs.readingMeasure]);
    if (prefs.reduceMotion) {
      root.setAttribute('data-reduced-motion', 'true');
    } else {
      root.removeAttribute('data-reduced-motion');
    }
    try {
      window.localStorage.setItem('nn-reader-prefs', JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  const setThemePreference = useCallback((pref: ThemePreference) => {
    setThemePreferenceState(pref);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemePreferenceState((prev) => {
      const currentResolved = prev === 'system' ? getSystemTheme() : prev;
      return currentResolved === 'light' ? 'dark' : 'light';
    });
  }, []);

  const setReadingSize = useCallback((readingSize: ReadingSize) => {
    setPrefs((prev) => ({ ...prev, readingSize }));
  }, []);

  const setReadingMeasure = useCallback((readingMeasure: ReadingMeasure) => {
    setPrefs((prev) => ({ ...prev, readingMeasure }));
  }, []);

  const setReduceMotion = useCallback((reduceMotion: boolean) => {
    setPrefs((prev) => ({ ...prev, reduceMotion }));
  }, []);

  const resetPreferences = useCallback(() => {
    setThemePreferenceState('light');
    setPrefs(DEFAULT_PREFS);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themePreference,
        setThemePreference,
        toggleTheme,
        readingSize: prefs.readingSize,
        setReadingSize,
        readingMeasure: prefs.readingMeasure,
        setReadingMeasure,
        reduceMotion: prefs.reduceMotion,
        setReduceMotion,
        resetPreferences,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
