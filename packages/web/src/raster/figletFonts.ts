import type { RasterCell } from '@tuicraft/core';
import figlet from 'figlet';
import ansiShadowFont from 'figlet/importable-fonts/ANSI Shadow.js';
import bellFont from 'figlet/importable-fonts/Bell.js';
import cursiveFont from 'figlet/importable-fonts/Cursive.js';
import doomFont from 'figlet/importable-fonts/Doom.js';
import frakturFont from 'figlet/importable-fonts/Fraktur.js';
import georgia11Font from 'figlet/importable-fonts/Georgia11.js';
import nvScriptFont from 'figlet/importable-fonts/NV Script.js';
import romanFont from 'figlet/importable-fonts/Roman.js';
import scriptFont from 'figlet/importable-fonts/Script.js';
import slantFont from 'figlet/importable-fonts/Slant.js';
import smallFont from 'figlet/importable-fonts/Small.js';
import standardFont from 'figlet/importable-fonts/Standard.js';

export interface FigletFontOption {
  id: string;
  label: string;
  category: 'Script' | 'Serif' | 'Gothic' | 'Display' | 'Classic';
}

export const FIGLET_FONTS: FigletFontOption[] = [
  { id: 'NV Script', label: 'NV Script', category: 'Script' },
  { id: 'Georgia11', label: 'Georgia Serif', category: 'Serif' },
  { id: 'Roman', label: 'Roman Editorial', category: 'Serif' },
  { id: 'Fraktur', label: 'Fraktur Gothic', category: 'Gothic' },
  { id: 'Script', label: 'Handwritten Script', category: 'Script' },
  { id: 'Cursive', label: 'Italic Cursive', category: 'Script' },
  { id: 'Bell', label: 'Bell Serif', category: 'Serif' },
  { id: 'Slant', label: 'Slant', category: 'Display' },
  { id: 'ANSI Shadow', label: 'ANSI Shadow', category: 'Display' },
  { id: 'Doom', label: 'Doom', category: 'Display' },
  { id: 'Standard', label: 'Standard', category: 'Classic' },
  { id: 'Small', label: 'Small', category: 'Classic' },
];

const FONT_DATA: Record<string, string> = {
  'NV Script': nvScriptFont,
  Georgia11: georgia11Font,
  Roman: romanFont,
  Fraktur: frakturFont,
  Script: scriptFont,
  Cursive: cursiveFont,
  Bell: bellFont,
  Slant: slantFont,
  'ANSI Shadow': ansiShadowFont,
  Doom: doomFont,
  Standard: standardFont,
  Small: smallFont,
};

const loaded = new Set<string>();

function ensureFont(fontId: string): string {
  const safeId = FONT_DATA[fontId] ? fontId : 'NV Script';
  if (!loaded.has(safeId)) {
    figlet.parseFont(safeId, FONT_DATA[safeId]!);
    loaded.add(safeId);
  }
  return safeId;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return [242, 218, 206];
}

function lerpHex(c1: string, c2: string, t: number): string {
  const [r1, g1, b1] = parseHex(c1);
  const [r2, g2, b2] = parseHex(c2);
  const h = (n: number): string => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${h(r1 + (r2 - r1) * t)}${h(g1 + (g2 - g1) * t)}${h(b1 + (b2 - b1) * t)}`;
}

export interface FigletRenderResult {
  gridWidth: number;
  gridHeight: number;
  cells: RasterCell[];
}

function scaleCellsToBox(
  src: RasterCell[],
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  defaultFg: string,
): FigletRenderResult {
  if (srcW === dstW && srcH === dstH) {
    return { gridWidth: srcW, gridHeight: srcH, cells: src };
  }

  // Fit preserving aspect ratio (with slight terminal readability headroom)
  const scale = Math.min(dstW / Math.max(1, srcW), dstH / Math.max(1, srcH));
  const outW = Math.max(1, Math.min(dstW, Math.round(srcW * scale)));
  const outH = Math.max(1, Math.min(dstH, Math.round(srcH * scale)));
  const out: RasterCell[] = new Array<RasterCell>(outW * outH);

  for (let y = 0; y < outH; y++) {
    const sy0 = Math.floor((y * srcH) / outH);
    const sy1 = Math.max(sy0 + 1, Math.ceil(((y + 1) * srcH) / outH));
    for (let x = 0; x < outW; x++) {
      const sx0 = Math.floor((x * srcW) / outW);
      const sx1 = Math.max(sx0 + 1, Math.ceil(((x + 1) * srcW) / outW));

      // Ink-preserving sample: prefer non-space glyphs inside the source region so thin strokes don't vanish
      let picked: RasterCell | null = null;
      if (outW >= srcW && outH >= srcH) {
        const nx = Math.min(srcW - 1, Math.floor((x * srcW) / outW));
        const ny = Math.min(srcH - 1, Math.floor((y * srcH) / outH));
        picked = src[ny * srcW + nx] ?? null;
      } else {
        const counts = new Map<string, { count: number; cell: RasterCell }>();
        for (let sy = sy0; sy < Math.min(srcH, sy1); sy++) {
          for (let sx = sx0; sx < Math.min(srcW, sx1); sx++) {
            const c = src[sy * srcW + sx];
            if (!c || c.char === ' ') continue;
            const entry = counts.get(c.char);
            if (entry) entry.count += 1;
            else counts.set(c.char, { count: 1, cell: c });
          }
        }
        let bestCount = 0;
        for (const entry of counts.values()) {
          if (entry.count > bestCount) {
            bestCount = entry.count;
            picked = entry.cell;
          }
        }
      }

      out[y * outW + x] = picked ? { ...picked } : { char: ' ', fg: defaultFg };
    }
  }

  return { gridWidth: outW, gridHeight: outH, cells: out };
}

export function renderFigletToCells(
  text: string,
  fontId: string,
  fgColor: string,
  gradientEndColor?: string,
  targetWidth?: number,
  targetHeight?: number,
): FigletRenderResult {
  const font = ensureFont(fontId);
  const content = (text || 'Nightfall').trim() || 'Nightfall';
  const raw = figlet.textSync(content, {
    font: font as figlet.Fonts,
    horizontalLayout: 'default',
    verticalLayout: 'default',
  });

  // Trim completely empty top/bottom lines for crisp positioning
  const lines = raw.split('\n');
  while (lines.length > 1 && lines[0]!.trim() === '') lines.shift();
  while (lines.length > 1 && lines[lines.length - 1]!.trim() === '') lines.pop();

  const maxWidth = Math.max(1, ...lines.map((l) => Array.from(l).length));
  const height = Math.max(1, lines.length);
  const cells: RasterCell[] = new Array<RasterCell>(maxWidth * height);

  for (let y = 0; y < height; y++) {
    const chars = Array.from(lines[y] ?? '');
    for (let x = 0; x < maxWidth; x++) {
      const ch = chars[x] ?? ' ';
      if (ch === ' ') {
        cells[y * maxWidth + x] = { char: ' ', fg: fgColor };
      } else {
        const fg = gradientEndColor
          ? lerpHex(fgColor, gradientEndColor, maxWidth > 1 ? x / (maxWidth - 1) : 0)
          : fgColor;
        cells[y * maxWidth + x] = { char: ch, fg };
      }
    }
  }

  if (targetWidth && targetHeight) {
    return scaleCellsToBox(cells, maxWidth, height, targetWidth, targetHeight, fgColor);
  }

  return { gridWidth: maxWidth, gridHeight: height, cells };
}
