/**
 * Crisp 3-row geometric monoline box-drawing font matching minimal TUI wordmarks
 * (like NAGHME). Uses pure Unicode box-drawing glyphs so it renders razor-sharp
 * in any terminal and with zero hairline gaps in our vector canvas renderer.
 */
const GLYPHS: Record<string, readonly [string, string, string]> = {
  A: ['┌─┐', '├─┤', '│ │'],
  B: ['┌─┐', '├─┴', '└─┘'],
  C: ['┌─┐', '│  ', '└─┘'],
  D: ['┌─┐', '│ │', '└─┘'],
  E: ['┌─┐', '├─ ', '└─┘'],
  F: ['┌─┐', '├─ ', '│  '],
  G: ['┌─┐', '│ ┐', '└─┘'],
  H: ['│ │', '├─┤', '│ │'],
  I: ['─┬─', ' │ ', '─┴─'],
  J: ['  │', '  │', '└─┘'],
  K: ['│ ╱', '├─ ', '│ ╲'],
  L: ['│  ', '│  ', '└─┘'],
  M: ['┌┬┐', '│││', '│ │'],
  N: ['┌┐│', '│││', '│└┘'],
  O: ['┌─┐', '│ │', '└─┘'],
  P: ['┌─┐', '├─┘', '│  '],
  Q: ['┌─┐', '│ │', '└─┼'],
  R: ['┌─┐', '├─┬', '│ │'],
  S: ['┌─┐', '└─┐', '└─┘'],
  T: ['─┬─', ' │ ', ' │ '],
  U: ['│ │', '│ │', '└─┘'],
  V: ['│ │', '│ │', '└┬┘'],
  W: ['│ │', '│││', '└┴┘'],
  X: ['┐ ┌', '─┼─', '┘ └'],
  Y: ['│ │', '└┬┘', ' │ '],
  Z: ['──┐', '┌─┘', '└──'],
  '0': ['┌─┐', '│ │', '└─┘'],
  '1': ['─┐ ', ' │ ', '─┴─'],
  '2': ['──┐', '┌─┘', '└──'],
  '3': ['──┐', ' ─┤', '──┘'],
  '4': ['│ │', '└─┤', '  │'],
  '5': ['┌──', '└─┐', '──┘'],
  '6': ['┌──', '├─┐', '└─┘'],
  '7': ['──┐', '  │', '  │'],
  '8': ['┌─┐', '├─┤', '└─┘'],
  '9': ['┌─┐', '└─┤', '──┘'],
  '-': ['   ', '───', '   '],
  '.': ['   ', '   ', ' · '],
  ':': ['   ', ' · ', ' · '],
  ' ': ['  ', '  ', '  '],
};

export function renderMonolineBanner(text: string): [string, string, string] {
  const upper = text.toUpperCase();
  const rows: [string, string, string] = ['', '', ''];
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i]!;
    const glyph = GLYPHS[ch] ?? ['┌─┐', '│?│', '└─┘'];
    const sep = i > 0 ? ' ' : '';
    rows[0] += sep + glyph[0];
    rows[1] += sep + glyph[1];
    rows[2] += sep + glyph[2];
  }
  return rows;
}
