import type { ThemeId } from './schema.js';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  swatch: string;
  bg: string;
  surface: string;
  fg: string;
  muted: string;
  border: string;
  borderFocused: string;
  accent: string;
  accentAlt: string;
  success: string;
  warning: string;
  danger: string;
  selectionBg: string;
  selectionFg: string;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  'tokyo-night': {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    swatch: '#7aa2f7',
    bg: '#1a1b26',
    surface: '#24283b',
    fg: '#c0caf5',
    muted: '#565f89',
    border: '#3b4261',
    borderFocused: '#7aa2f7',
    accent: '#7aa2f7',
    accentAlt: '#bb9af7',
    success: '#9ece6a',
    warning: '#e0af68',
    danger: '#f7768e',
    selectionBg: '#2e3c64',
    selectionFg: '#e0e6ff',
  },
  'catppuccin-mocha': {
    id: 'catppuccin-mocha',
    name: 'Catppuccin Mocha',
    swatch: '#cba6f7',
    bg: '#1e1e2e',
    surface: '#252538',
    fg: '#cdd6f4',
    muted: '#6c7086',
    border: '#45475a',
    borderFocused: '#cba6f7',
    accent: '#89b4fa',
    accentAlt: '#cba6f7',
    success: '#a6e3a1',
    warning: '#f9e2af',
    danger: '#f38ba8',
    selectionBg: '#313244',
    selectionFg: '#f5f7ff',
  },
  'gruvbox-dark': {
    id: 'gruvbox-dark',
    name: 'Gruvbox Dark',
    swatch: '#fabd2f',
    bg: '#282828',
    surface: '#32302f',
    fg: '#ebdbb2',
    muted: '#928374',
    border: '#504945',
    borderFocused: '#fabd2f',
    accent: '#fabd2f',
    accentAlt: '#83a598',
    success: '#b8bb26',
    warning: '#fabd2f',
    danger: '#fb4934',
    selectionBg: '#504945',
    selectionFg: '#fbf1c7',
  },
  'monochrome-amber': {
    id: 'monochrome-amber',
    name: 'Monochrome Amber',
    swatch: '#ffb454',
    bg: '#14110b',
    surface: '#1d180f',
    fg: '#ffcf86',
    muted: '#8c6e42',
    border: '#4f3e25',
    borderFocused: '#ffb454',
    accent: '#ffb454',
    accentAlt: '#ff8f40',
    success: '#ffd089',
    warning: '#ffb454',
    danger: '#ff7a45',
    selectionBg: '#3a2c17',
    selectionFg: '#ffe4b8',
  },
};

export const THEME_LIST: ThemePalette[] = [
  THEMES['tokyo-night'],
  THEMES['catppuccin-mocha'],
  THEMES['gruvbox-dark'],
  THEMES['monochrome-amber'],
];

export function getTheme(id: ThemeId): ThemePalette {
  return THEMES[id];
}
