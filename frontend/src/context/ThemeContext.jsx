import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';

/**
 * Theme (light / dark) management.
 *
 * - Light is the default.
 * - The choice is saved in localStorage and restored on reload
 *   (index.html also applies it before React starts, to avoid a flash).
 * - The theme is applied as <html data-theme="dark">, which switches the CSS variables
 *   defined in styles/theme.css.
 */

const STORAGE_KEY = 'paanipact-theme';
const ThemeContext = createContext(null);

function getInitialTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  // useLayoutEffect runs before the browser paints, so there is no flicker,
  // and before children's useEffect (charts read the new colours there).
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* storage unavailable – theme still works for this session */
    }
  }, [theme]);

  const setTheme = useCallback((next) => setThemeState(next === 'dark' ? 'dark' : 'light'), []);
  const toggleTheme = useCallback(() => setThemeState((t) => (t === 'dark' ? 'light' : 'dark')), []);

  const value = useMemo(() => ({ theme, isDark: theme === 'dark', setTheme, toggleTheme }), [theme, setTheme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
  return context;
}
