import type { ThemeId } from '@tuicraft/core';

export interface PreviewTheme {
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
  selectionBg: string;
  selectionFg: string;
}

export const PREVIEW_THEMES: Record<ThemeId, PreviewTheme> = {
  'tokyo-night': {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    swatch: '#7aa2f7',
    bg: '#1a1b26',
    surface: '#24283b',
    fg: '#c0caf5',
    muted: '#565f89',
    border: '#3b4261',
    borderFocused: '#d49a9a',
    accent: '#7aa2f7',
    accentAlt: '#bb9af7',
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
    borderFocused: '#d49a9a',
    accent: '#89b4fa',
    accentAlt: '#cba6f7',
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
    borderFocused: '#d49a9a',
    accent: '#fabd2f',
    accentAlt: '#83a598',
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
    selectionBg: '#3a2c17',
    selectionFg: '#ffe4b8',
  },
};

export const THEME_LIST: PreviewTheme[] = [
  PREVIEW_THEMES['tokyo-night'],
  PREVIEW_THEMES['catppuccin-mocha'],
  PREVIEW_THEMES['gruvbox-dark'],
  PREVIEW_THEMES['monochrome-amber'],
];
