import type { RasterCell } from '@tuicraft/core';

export interface CuratedFont {
  family: string;
  label: string;
  category: 'Cursive' | 'Display' | 'Serif' | 'Pixel' | 'Mono';
}

export const CURATED_FONTS: CuratedFont[] = [
  { family: 'Pacifico', label: 'Pacifico', category: 'Cursive' },
  { family: 'Dancing Script', label: 'Dancing Script', category: 'Cursive' },
  { family: 'Satisfy', label: 'Satisfy', category: 'Cursive' },
  { family: 'Great Vibes', label: 'Great Vibes', category: 'Cursive' },
  { family: 'Syne', label: 'Syne', category: 'Display' },
  { family: 'Righteous', label: 'Righteous', category: 'Display' },
  { family: 'Bungee', label: 'Bungee', category: 'Display' },
  { family: 'Playfair Display', label: 'Playfair Display', category: 'Serif' },
  { family: 'Silkscreen', label: 'Silkscreen', category: 'Pixel' },
  { family: 'JetBrains Mono', label: 'JetBrains Mono', category: 'Mono' },
];

export interface RasterizeOptions {
  source: 'text' | 'image';
  renderMode: 'half_block' | 'braille';
  gridWidth: number;
  gridHeight: number;
  text: string;
  fontFamily: string;
  fontWeight?: number;
  italic?: boolean;
  fgColor: string;
  gradientEndColor?: string;
  imageDataUrl?: string;
  threshold?: number;
}

export interface BakedRasterResult {
  gridWidth: number;
  gridHeight: number;
  cells: RasterCell[];
}

function toHex(r: number, g: number, b: number): string {
  const h = (n: number): string => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

// Standard Unicode Braille dot bit layout (col 0..1, row 0..3)
const BRAILLE_BITS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 0x01],
  [0, 1, 0x02],
  [0, 2, 0x04],
  [1, 0, 0x08],
  [1, 1, 0x10],
  [1, 2, 0x20],
  [0, 3, 0x40],
  [1, 3, 0x80],
];

function drawTextOntoCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: RasterizeOptions,
): void {
  ctx.clearRect(0, 0, w, h);
  const text = (opts.text || 'tuicraft').trim() || 'tuicraft';
  const weight = opts.fontWeight ?? 700;
  const style = opts.italic ? 'italic ' : '';

  // Fit font size dynamically so text fills ~86% width and ~78% height cleanly
  let size = Math.max(8, Math.floor(h * 0.85));
  ctx.font = `${style}${weight} ${size}px "${opts.fontFamily}", cursive, sans-serif`;
  const measured = Math.max(1, ctx.measureText(text).width);
  const maxW = w * 0.9;
  if (measured > maxW) {
    size = Math.max(8, Math.floor(size * (maxW / measured)));
    ctx.font = `${style}${weight} ${size}px "${opts.fontFamily}", cursive, sans-serif`;
  }

  if (opts.gradientEndColor) {
    const grad = ctx.createLinearGradient(0, 0, w, h * 0.5);
    grad.addColorStop(0, opts.fgColor);
    grad.addColorStop(1, opts.gradientEndColor);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = opts.fgColor;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + size * 0.04);
}

function pixelsToCells(
  data: Uint8ClampedArray,
  pw: number,
  ph: number,
  gw: number,
  gh: number,
  mode: 'half_block' | 'braille',
  threshold: number,
): RasterCell[] {
  const cells: RasterCell[] = new Array<RasterCell>(gw * gh);

  if (mode === 'half_block') {
    for (let cy = 0; cy < gh; cy++) {
      for (let cx = 0; cx < gw; cx++) {
        const yTop = cy * 2;
        const yBot = yTop + 1;
        const topIdx = (yTop * pw + cx) * 4;
        const botIdx = (Math.min(ph - 1, yBot) * pw + cx) * 4;

        const aTop = data[topIdx + 3] ?? 0;
        const aBot = data[botIdx + 3] ?? 0;
        const topOn = aTop >= threshold * 0.5;
        const botOn = aBot >= threshold * 0.5;

        if (!topOn && !botOn) {
          cells[cy * gw + cx] = { char: ' ', fg: '#f2dace' };
        } else if (topOn && !botOn) {
          cells[cy * gw + cx] = {
            char: '▀',
            fg: toHex(data[topIdx]!, data[topIdx + 1]!, data[topIdx + 2]!),
          };
        } else if (!topOn && botOn) {
          cells[cy * gw + cx] = {
            char: '▄',
            fg: toHex(data[botIdx]!, data[botIdx + 1]!, data[botIdx + 2]!),
          };
        } else {
          cells[cy * gw + cx] = {
            char: '▀',
            fg: toHex(data[topIdx]!, data[topIdx + 1]!, data[topIdx + 2]!),
            bg: toHex(data[botIdx]!, data[botIdx + 1]!, data[botIdx + 2]!),
          };
        }
      }
    }
    return cells;
  }

  // Braille 2x4 dot matrix mode (ultra-crisp for cursive curves & SVG icons)
  for (let cy = 0; cy < gh; cy++) {
    for (let cx = 0; cx < gw; cx++) {
      let mask = 0;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let lit = 0;

      for (const [dx, dy, bit] of BRAILLE_BITS) {
        const px = cx * 2 + dx;
        const py = cy * 4 + dy;
        if (px >= pw || py >= ph) continue;
        const idx = (py * pw + px) * 4;
        const a = data[idx + 3] ?? 0;
        const r = data[idx] ?? 0;
        const g = data[idx + 1] ?? 0;
        const b = data[idx + 2] ?? 0;
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        // Transparent pixels off; opaque pixels checked by alpha or brightness
        if (a > 60 && (a < 245 ? a >= threshold * 0.65 : luma >= threshold * 0.25)) {
          mask |= bit;
          rSum += r;
          gSum += g;
          bSum += b;
          lit += 1;
        }
      }

      if (mask === 0 || lit === 0) {
        cells[cy * gw + cx] = { char: ' ', fg: '#f2dace' };
      } else {
        cells[cy * gw + cx] = {
          char: String.fromCodePoint(0x2800 + mask),
          fg: toHex(rSum / lit, gSum / lit, bSum / lit),
        };
      }
    }
  }
  return cells;
}

export function rasterizeTextSync(opts: RasterizeOptions): BakedRasterResult {
  const gw = Math.max(2, Math.min(200, Math.floor(opts.gridWidth)));
  const gh = Math.max(1, Math.min(60, Math.floor(opts.gridHeight)));
  const pw = opts.renderMode === 'braille' ? gw * 2 : gw;
  const ph = opts.renderMode === 'braille' ? gh * 4 : gh * 2;

  const canvas = document.createElement('canvas');
  canvas.width = pw;
  canvas.height = ph;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { gridWidth: gw, gridHeight: gh, cells: [] };

  drawTextOntoCanvas(ctx, pw, ph, opts);
  const img = ctx.getImageData(0, 0, pw, ph);
  const cells = pixelsToCells(img.data, pw, ph, gw, gh, opts.renderMode, opts.threshold ?? 110);
  return { gridWidth: gw, gridHeight: gh, cells };
}

export async function rasterizeArt(opts: RasterizeOptions): Promise<BakedRasterResult> {
  const gw = Math.max(2, Math.min(200, Math.floor(opts.gridWidth)));
  const gh = Math.max(1, Math.min(60, Math.floor(opts.gridHeight)));
  const pw = opts.renderMode === 'braille' ? gw * 2 : gw;
  const ph = opts.renderMode === 'braille' ? gh * 4 : gh * 2;

  if (opts.source === 'text') {
    try {
      await document.fonts.load(`${opts.italic ? 'italic ' : ''}${opts.fontWeight ?? 700} 32px "${opts.fontFamily}"`);
    } catch {
      // Fallback font renders gracefully if offline
    }
    return rasterizeTextSync({ ...opts, gridWidth: gw, gridHeight: gh });
  }

  if (!opts.imageDataUrl) {
    return { gridWidth: gw, gridHeight: gh, cells: [] };
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const imgEl = new Image();
    imgEl.onload = () => resolve(imgEl);
    imgEl.onerror = () => reject(new Error('Failed to load image'));
    imgEl.src = opts.imageDataUrl!;
  });

  const canvas = document.createElement('canvas');
  canvas.width = pw;
  canvas.height = ph;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { gridWidth: gw, gridHeight: gh, cells: [] };

  ctx.clearRect(0, 0, pw, ph);
  // Fit preserving aspect ratio centered inside target cell box
  const scale = Math.min(pw / Math.max(1, image.width), ph / Math.max(1, image.height));
  const dw = image.width * scale;
  const dh = image.height * scale;
  ctx.drawImage(image, (pw - dw) / 2, (ph - dh) / 2, dw, dh);

  const imgData = ctx.getImageData(0, 0, pw, ph);
  const cells = pixelsToCells(imgData.data, pw, ph, gw, gh, opts.renderMode, opts.threshold ?? 110);
  return { gridWidth: gw, gridHeight: gh, cells };
}
