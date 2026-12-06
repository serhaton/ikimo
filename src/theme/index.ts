/**
 * Tema girişi. Bileşenler yalnızca `useTheme()` çağırır. Ekran bir paketin (temanın)
 * paletini `ThemeProvider` ile verirse o ekrandaki bütün bileşenler o renkleri kullanır.
 */
import { createContext, useContext } from 'react';

import { palettes, type Palette } from './colors';

export * from './colors';
export * from './device';
export * from './tokens';

export interface Theme {
  colors: Palette;
}

const ThemeContext = createContext<Theme>({ colors: palettes.classic });

export const ThemeProvider = ThemeContext.Provider;

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
