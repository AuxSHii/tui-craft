export type ColorMode = 'truecolor' | 'ansi256' | 'ansi16' | 'ascii';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const ANSI_16_PALETTE: ReadonlyArray<{ name: string; hex: string; rgb: Rgb }> = [
  { name: 'black', hex: '#000000', rgb: { r: 0, g: 0, b: 0 } },
  { name: 'red', hex: '#aa0000', rgb: { r: 170, g: 0, b: 0 } },
  { name: 'green', hex: '#00aa00', rgb: { r: 0, g: 170, b: 0 } },
  { name: 'yellow', hex: '#aa5500', rgb: { r: 170, g: 85, b: 0 } },
  { name: 'blue', hex: '#0000aa', rgb: { r: 0, g: 0, b: 170 } },
  { name: 'magenta', hex: '#aa00aa', rgb: { r: 170, g: 0, b: 170 } },
  { name: 'cyan', hex: '#00aaaa', rgb: { r: 0, g: 170, b: 170 } },
  { name: 'white', hex: '#aaaaaa', rgb: { r: 170, g: 170, b: 170 } },
  { name: 'gray', hex: '#555555', rgb: { r: 85, g: 85, b: 85 } },
  { name: 'bright-red', hex: '#ff5555', rgb: { r: 255, g: 85, b: 85 } },
  { name: 'bright-green', hex: '#55ff55', rgb: { r: 85, g: 255, b: 85 } },
  { name: 'bright-yellow', hex: '#ffff55', rgb: { r: 255, g: 255, b: 85 } },
  { name: 'bright-blue', hex: '#5555ff', rgb: { r: 85, g: 85, b: 255 } },
  { name: 'bright-magenta', hex: '#ff55ff', rgb: { r: 255, g: 85, b: 255 } },
  { name: 'bright-cyan', hex: '#55ffff', rgb: { r: 85, g: 255, b: 255 } },
  { name: 'bright-white', hex: '#ffffff', rgb: { r: 255, g: 255, b: 255 } },
];

const NAMED_COLORS = new Map<string, Rgb>(ANSI_16_PALETTE.map((c) => [c.name, c.rgb]));
NAMED_COLORS.set('grey', { r: 85, g: 85, b: 85 });

export function parseColor(input: string): Rgb | null {
  const value = input.trim().toLowerCase();
  const named = NAMED_COLORS.get(value);
  if (named) return named;

  if (!value.startsWith('#')) return null;
  const hex = value.slice(1);
  if (hex.length === 3) {
    const r = Number.parseInt(hex[0]! + hex[0]!, 16);
    const g = Number.parseInt(hex[1]! + hex[1]!, 16);
    const b = Number.parseInt(hex[2]! + hex[2]!, 16);
    return Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) ? { r, g, b } : null;
  }
  if (hex.length === 6) {
    const r = Number.parseInt(hex.slice(0, 2), 16);
    const g = Number.parseInt(hex.slice(2, 4), 16);
    const b = Number.parseInt(hex.slice(4, 6), 16);
    return Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) ? { r, g, b } : null;
  }
  return null;
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const clampHex = (n: number): string =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${clampHex(r)}${clampHex(g)}${clampHex(b)}`;
}

const CUBE_STEPS = [0, 95, 135, 175, 215, 255] as const;

function nearestCubeStep(channel: number): number {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < CUBE_STEPS.length; i++) {
    const dist = Math.abs(channel - CUBE_STEPS[i]!);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return best;
}

function distanceSq(a: Rgb, b: Rgb): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

export function rgbToAnsi256(rgb: Rgb): { index: number; rgb: Rgb; hex: string } {
  const ri = nearestCubeStep(rgb.r);
  const gi = nearestCubeStep(rgb.g);
  const bi = nearestCubeStep(rgb.b);
  const cubeRgb: Rgb = {
    r: CUBE_STEPS[ri]!,
    g: CUBE_STEPS[gi]!,
    b: CUBE_STEPS[bi]!,
  };
  const cubeIndex = 16 + 36 * ri + 6 * gi + bi;

  const avg = (rgb.r + rgb.g + rgb.b) / 3;
  const grayStep = Math.max(0, Math.min(23, Math.round((avg - 8) / 10)));
  const grayVal = 8 + grayStep * 10;
  const grayRgb: Rgb = { r: grayVal, g: grayVal, b: grayVal };
  const grayIndex = 232 + grayStep;

  if (distanceSq(rgb, grayRgb) < distanceSq(rgb, cubeRgb)) {
    return { index: grayIndex, rgb: grayRgb, hex: rgbToHex(grayRgb) };
  }
  return { index: cubeIndex, rgb: cubeRgb, hex: rgbToHex(cubeRgb) };
}

export function rgbToAnsi16(rgb: Rgb): { index: number; name: string; rgb: Rgb; hex: string } {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < ANSI_16_PALETTE.length; i++) {
    const dist = distanceSq(rgb, ANSI_16_PALETTE[i]!.rgb);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  const entry = ANSI_16_PALETTE[bestIdx]!;
  return { index: bestIdx, name: entry.name, rgb: entry.rgb, hex: entry.hex };
}

export function downsampleColor(
  color: string,
  mode: ColorMode,
  role: 'fg' | 'bg' = 'fg',
): string {
  if (mode === 'ascii') {
    return role === 'fg' ? '#d4d4d4' : '#000000';
  }
  const rgb = parseColor(color);
  if (!rgb) return color;
  if (mode === 'truecolor') return rgbToHex(rgb);
  if (mode === 'ansi256') return rgbToAnsi256(rgb).hex;
  return rgbToAnsi16(rgb).hex;
}

export function dimColor(color: string, factor = 0.42): string {
  const rgb = parseColor(color);
  if (!rgb) return color;
  return rgbToHex({
    r: rgb.r * factor,
    g: rgb.g * factor,
    b: rgb.b * factor,
  });
}

const ASCII_GLYPH_MAP: Record<string, string> = {
  '┌': '+',
  '┐': '+',
  '└': '+',
  '┘': '+',
  '╭': '+',
  '╮': '+',
  '╰': '+',
  '╯': '+',
  '─': '-',
  '━': '-',
  '│': '|',
  '┃': '|',
  '├': '+',
  '┤': '+',
  '┬': '+',
  '┴': '+',
  '┼': '+',
  '╔': '+',
  '╗': '+',
  '╚': '+',
  '╝': '+',
  '═': '=',
  '║': '|',
  '╠': '+',
  '╣': '+',
  '╦': '+',
  '╩': '+',
  '╬': '+',
  // Half-block & fill chars
  '▀': '^',
  '▄': '_',
  '█': '#',
  '▓': '#',
  '▒': '=',
  '░': '.',
  // Sparkline bars
  '▇': '#',
  '▆': '#',
  '▅': '=',
  '▃': '-',
  '▂': '_',
  '▁': '_',
  // Common UI glyphs
  '▸': '>',
  '►': '>',
  '•': '*',
  '·': '.',
  '♪': '*',
  '—': '-',
  '–': '-',
};

export function toAsciiFallback(ch: string): string {
  const mapped = ASCII_GLYPH_MAP[ch];
  if (mapped) return mapped;
  const code = ch.codePointAt(0) ?? 32;
  // Braille block U+2800..U+28FF degrades to density ASCII
  if (code >= 0x2800 && code <= 0x28ff) {
    const bits = code - 0x2800;
    let pop = 0;
    let n = bits;
    while (n > 0) {
      pop += n & 1;
      n >>= 1;
    }
    if (pop === 0) return ' ';
    if (pop <= 2) return '.';
    if (pop <= 4) return ':';
    if (pop <= 6) return '*';
    return '#';
  }
  if (code >= 32 && code <= 126) return ch;
  return '?';
}
