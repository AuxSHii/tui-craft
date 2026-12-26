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

// Unicode Braille 2x4 dot matrix bit weights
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

/**
 * Supersampled rasterizer that preserves TRUE terminal cell aspect ratio (cellW / cellH ≈ 0.44)
 * so text in Braille and Half-Block modes stays crisp, proportionate, and readable instead of
 * squished or turned into solid blocks!
 */
function sampleCanvasAtAspect(
  pw: number,
  ph: number,
  opts: RasterizeOptions,
  image?: HTMLImageElement,
): Uint8ClampedArray {
  // Render into a high-resolution canvas (4× per sample dot), then area-average down
  const scale = 4;
  const hw = pw * scale;
  const hh = ph * scale;

  const hi = document.createElement('canvas');
  hi.width = hw;
  hi.height = hh;
  const ctx = hi.getContext('2d', { willReadFrequently: true });
  if (!ctx) return new Uint8ClampedArray(pw * ph * 4);

  ctx.clearRect(0, 0, hw, hh);

  if (opts.source === 'image' && image) {
    const s = Math.min(hw / Math.max(1, image.width), hh / Math.max(1, image.height));
    const dw = image.width * s;
    const dh = image.height * s;
    ctx.drawImage(image, (hw - dw) / 2, (hh - dh) / 2, dw, dh);
  } else {
    const text = (opts.text || 'tuicraft').trim() || 'tuicraft';
    const weight = opts.fontWeight ?? 700;
    const italic = opts.italic ? 'italic ' : '';

    // True font size fits cleanly with generous margins so strokes stay crisp & separated
    let fontSize = Math.max(14, Math.floor(hh * 0.72));
    ctx.font = `${italic}${weight} ${fontSize}px "${opts.fontFamily}", sans-serif`;
    const measured = Math.max(1, ctx.measureText(text).width);
    const maxW = hw * 0.92;
    if (measured > maxW) {
      fontSize = Math.max(10, Math.floor(fontSize * (maxW / measured)));
      ctx.font = `${italic}${weight} ${fontSize}px "${opts.fontFamily}", sans-serif`;
    }

    if (opts.gradientEndColor) {
      const grad = ctx.createLinearGradient(0, 0, hw, hh * 0.4);
      grad.addColorStop(0, opts.fgColor);
      grad.addColorStop(1, opts.gradientEndColor);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = opts.fgColor;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, hw / 2, hh / 2 + fontSize * 0.04);
  }

  // Downsample 4x4 boxes into target pw x ph pixels
  const src = ctx.getImageData(0, 0, hw, hh).data;
  const out = new Uint8ClampedArray(pw * ph * 4);
  const blockCount = scale * scale;

  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const i = ((y * scale + sy) * hw + (x * scale + sx)) * 4;
          const pa = src[i + 3] ?? 0;
          r += (src[i] ?? 0) * pa;
          g += (src[i + 1] ?? 0) * pa;
          b += (src[i + 2] ?? 0) * pa;
          a += pa;
        }
      }
      const oi = (y * pw + x) * 4;
      if (a > 0) {
        out[oi] = Math.round(r / a);
        out[oi + 1] = Math.round(g / a);
        out[oi + 2] = Math.round(b / a);
        out[oi + 3] = Math.round(a / blockCount);
      }
    }
  }
  return out;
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
  // Crisp alpha cutoff avoids bleeding halos into giant solid rectangles!
  const cutoff = Math.max(40, Math.min(240, threshold));

  if (mode === 'half_block') {
    for (let cy = 0; cy < gh; cy++) {
      for (let cx = 0; cx < gw; cx++) {
        const yTop = cy * 2;
        const yBot = Math.min(ph - 1, yTop + 1);
        const ti = (yTop * pw + cx) * 4;
        const bi = (yBot * pw + cx) * 4;

        const topOn = (data[ti + 3] ?? 0) >= cutoff;
        const botOn = (data[bi + 3] ?? 0) >= cutoff;

        if (!topOn && !botOn) {
          cells[cy * gw + cx] = { char: ' ', fg: '#f2dace' };
        } else if (topOn && !botOn) {
          cells[cy * gw + cx] = {
            char: '▀',
            fg: toHex(data[ti]!, data[ti + 1]!, data[ti + 2]!),
          };
        } else if (!topOn && botOn) {
          cells[cy * gw + cx] = {
            char: '▄',
            fg: toHex(data[bi]!, data[bi + 1]!, data[bi + 2]!),
          };
        } else {
          cells[cy * gw + cx] = {
            char: '▀',
            fg: toHex(data[ti]!, data[ti + 1]!, data[ti + 2]!),
            bg: toHex(data[bi]!, data[bi + 1]!, data[bi + 2]!),
          };
        }
      }
    }
    return cells;
  }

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
        const i = (py * pw + px) * 4;
        const a = data[i + 3] ?? 0;
        if (a >= cutoff * 0.85) {
          mask |= bit;
          rSum += data[i] ?? 0;
          gSum += data[i + 1] ?? 0;
          bSum += data[i + 2] ?? 0;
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

export async function rasterizeArt(opts: RasterizeOptions): Promise<BakedRasterResult> {
  const gw = Math.max(2, Math.min(200, Math.floor(opts.gridWidth)));
  const gh = Math.max(1, Math.min(60, Math.floor(opts.gridHeight)));
  const pw = opts.renderMode === 'braille' ? gw * 2 : gw;
  const ph = opts.renderMode === 'braille' ? gh * 4 : gh * 2;
  const threshold = opts.threshold ?? 135;

  if (opts.source === 'text') {
    try {
      await document.fonts.load(`${opts.italic ? 'italic ' : ''}${opts.fontWeight ?? 700} 48px "${opts.fontFamily}"`);
    } catch {
      // Fallback font gracefully if offline
    }
    const pixels = sampleCanvasAtAspect(pw, ph, opts);
    return {
      gridWidth: gw,
      gridHeight: gh,
      cells: pixelsToCells(pixels, pw, ph, gw, gh, opts.renderMode, threshold),
    };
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

  const pixels = sampleCanvasAtAspect(pw, ph, opts, image);
  return {
    gridWidth: gw,
    gridHeight: gh,
    cells: pixelsToCells(pixels, pw, ph, gw, gh, opts.renderMode, threshold),
  };
}
