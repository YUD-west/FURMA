export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeOption {
  mode: ThemeMode;
  labelKey: 'themeLight' | 'themeDark' | 'themeSystem';
  descKey: 'themeLightDesc' | 'themeDarkDesc' | 'themeSystemDesc';
  icon: string;
}

export interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}
