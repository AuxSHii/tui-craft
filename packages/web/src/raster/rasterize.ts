import type { AsciiCharset, RasterCell } from '@tuicraft/core';

export interface CuratedFont {
  family: string;
  label: string;
  category: 'Cursive' | 'Serif' | 'Gothic' | 'Display' | 'Pixel' | 'Mono';
}

export const CURATED_FONTS: CuratedFont[] = [
  { family: 'UnifrakturMaguntia', label: 'Fraktur Gothic', category: 'Gothic' },
  { family: 'Playfair Display', label: 'Playfair Display', category: 'Serif' },
  { family: 'Instrument Serif', label: 'Instrument Serif', category: 'Serif' },
  { family: 'Cinzel', label: 'Cinzel Classic', category: 'Serif' },
  { family: 'Times New Roman', label: 'Times New Roman', category: 'Serif' },
  { family: 'Great Vibes', label: 'Great Vibes', category: 'Cursive' },
  { family: 'Dancing Script', label: 'Dancing Script', category: 'Cursive' },
  { family: 'Pacifico', label: 'Pacifico', category: 'Cursive' },
  { family: 'Satisfy', label: 'Satisfy', category: 'Cursive' },
  { family: 'Syne', label: 'Syne', category: 'Display' },
  { family: 'Righteous', label: 'Righteous', category: 'Display' },
  { family: 'Bungee', label: 'Bungee', category: 'Display' },
  { family: 'Silkscreen', label: 'Silkscreen', category: 'Pixel' },
  { family: 'JetBrains Mono', label: 'JetBrains Mono', category: 'Mono' },
];

export type RasterRenderMode = 'half_block' | 'braille' | 'ascii';

export interface RasterizeOptions {
  source: 'text' | 'image';
  renderMode: RasterRenderMode;
  asciiCharset?: AsciiCharset;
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

function sampleCanvasAtAspect(
  pw: number,
  ph: number,
  opts: RasterizeOptions,
  image?: HTMLImageElement,
): Uint8ClampedArray {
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

    // Stretch canvas slightly horizontally for ASCII mode so cells match real ~1:2 aspect ratio
    const isAscii = opts.renderMode === 'ascii';
    const drawScaleX = isAscii ? 0.56 : 1;

    ctx.save();
    ctx.translate(hw / 2, hh / 2);
    if (isAscii) ctx.scale(drawScaleX, 1);

    let fontSize = Math.max(14, Math.floor(hh * 0.78));
    ctx.font = `${italic}${weight} ${fontSize}px "${opts.fontFamily}", Georgia, serif`;
    const measured = Math.max(1, ctx.measureText(text).width);
    const maxW = (hw / drawScaleX) * 0.94;
    if (measured > maxW) {
      fontSize = Math.max(10, Math.floor(fontSize * (maxW / measured)));
      ctx.font = `${italic}${weight} ${fontSize}px "${opts.fontFamily}", Georgia, serif`;
    }

    if (opts.gradientEndColor) {
      const halfSpan = maxW * 0.5;
      const grad = ctx.createLinearGradient(-halfSpan, 0, halfSpan, 0);
      grad.addColorStop(0, opts.fgColor);
      grad.addColorStop(1, opts.gradientEndColor);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = opts.fgColor;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, fontSize * 0.04);
    ctx.restore();
  }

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

function alphaAt(data: Uint8ClampedArray, pw: number, ph: number, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= pw || y >= ph) return 0;
  return data[(y * pw + x) * 4 + 3] ?? 0;
}

/**
 * Character-based hero typography engine inspired by classic FIGlet & nvscript / nightfall-tui.
 * Matches edge orientation (vertical / horizontal / diagonal) and stroke density to crisp
 * ASCII glyphs (`8`, `d`, `b`, `P`, `Y`, `I`, `,`, `'`, `/`, `\`, `_`, `-`, `g`, etc.).
 */
function pixelsToAsciiCells(
  data: Uint8ClampedArray,
  pw: number,
  ph: number,
  charset: AsciiCharset,
  threshold: number,
): RasterCell[] {
  const cells: RasterCell[] = new Array<RasterCell>(pw * ph);
  const cutoff = Math.max(25, Math.min(200, Math.round(threshold * 0.55)));

  const ramps: Record<AsciiCharset, string> = {
    nightfall: ".,'`_dPb8gY",
    classic: '.,:;i1tfLCG08@',
    slash: '._,-~/\\|()[]#8',
    minimal: '.:-=+*#%@',
  };

  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const idx = (y * pw + x) * 4;
      const a = data[idx + 3] ?? 0;
      if (a < cutoff) {
        cells[y * pw + x] = { char: ' ', fg: '#f2dace' };
        continue;
      }

      const norm = Math.max(0, Math.min(1, (a - cutoff) / Math.max(1, 255 - cutoff)));
      const fg = toHex(data[idx]!, data[idx + 1]!, data[idx + 2]!);

      if (charset === 'nightfall') {
        const up = alphaAt(data, pw, ph, x, y - 1);
        const down = alphaAt(data, pw, ph, x, y + 1);
        const left = alphaAt(data, pw, ph, x - 1, y);
        const right = alphaAt(data, pw, ph, x + 1, y);
        const tl = alphaAt(data, pw, ph, x - 1, y - 1);
        const tr = alphaAt(data, pw, ph, x + 1, y - 1);
        const bl = alphaAt(data, pw, ph, x - 1, y + 1);
        const br = alphaAt(data, pw, ph, x + 1, y + 1);

        let ch = '8';
        if (norm > 0.72) {
          if (up < cutoff && left < cutoff) ch = ',';
          else if (up < cutoff && right < cutoff) ch = 'g';
          else if (down < cutoff && left < cutoff) ch = 'Y';
          else if (down < cutoff && right < cutoff) ch = 'P';
          else if (up < cutoff) ch = '8';
          else if (left < cutoff) ch = 'I';
          else if (right < cutoff) ch = 'b';
          else ch = '8';
        } else if (norm > 0.35) {
          if (down > up + 45 && right > left + 35) ch = 'd';
          else if (down > up + 45 && left > right + 35) ch = 'b';
          else if (up > down + 45 && right > left + 35) ch = 'Y';
          else if (up > down + 45 && left > right + 35) ch = 'P';
          else if (Math.abs(tl + br - (tr + bl)) > 160) ch = tl + br > tr + bl ? 'b' : 'd';
          else if (up + down > left + right + 60) ch = 'I';
          else ch = 'g';
        } else {
          if (down > up + 30) ch = ',';
          else if (up > down + 30) ch = "'";
          else ch = '`';
        }

        cells[y * pw + x] = { char: ch, fg };
        continue;
      }

      if (charset === 'slash') {
        const up = alphaAt(data, pw, ph, x, y - 1);
        const down = alphaAt(data, pw, ph, x, y + 1);
        const left = alphaAt(data, pw, ph, x - 1, y);
        const right = alphaAt(data, pw, ph, x + 1, y);
        const tl = alphaAt(data, pw, ph, x - 1, y - 1);
        const tr = alphaAt(data, pw, ph, x + 1, y - 1);
        const bl = alphaAt(data, pw, ph, x - 1, y + 1);
        const br = alphaAt(data, pw, ph, x + 1, y + 1);

        let ch = '#';
        if (norm < 0.28) ch = down > up ? ',' : "'";
        else if (Math.abs(tr + bl - (tl + br)) > 180) ch = tr + bl > tl + br ? '/' : '\\';
        else if (up + down > left + right + 80) ch = '|';
        else if (left + right > up + down + 80) ch = down > up ? '_' : '-';
        else ch = norm > 0.72 ? '8' : 'o';

        cells[y * pw + x] = { char: ch, fg };
        continue;
      }

      const ramp = ramps[charset];
      const ri = Math.min(ramp.length - 1, Math.floor(norm * ramp.length));
      cells[y * pw + x] = { char: ramp[ri]!, fg };
    }
  }
  return cells;
}

function pixelsToCells(
  data: Uint8ClampedArray,
  pw: number,
  ph: number,
  gw: number,
  gh: number,
  mode: RasterRenderMode,
  threshold: number,
  asciiCharset: AsciiCharset,
): RasterCell[] {
  if (mode === 'ascii') {
    return pixelsToAsciiCells(data, pw, ph, asciiCharset, threshold);
  }

  const cells: RasterCell[] = new Array<RasterCell>(gw * gh);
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
  const ph = opts.renderMode === 'braille' ? gh * 4 : opts.renderMode === 'half_block' ? gh * 2 : gh;
  const threshold = opts.threshold ?? 135;
  const asciiCharset = opts.asciiCharset ?? 'nightfall';

  if (opts.source === 'text') {
    try {
      await document.fonts.load(`${opts.italic ? 'italic ' : ''}${opts.fontWeight ?? 700} 48px "${opts.fontFamily}"`);
    } catch {
      // Fallback gracefully if offline
    }
    const pixels = sampleCanvasAtAspect(pw, ph, opts);
    return {
      gridWidth: gw,
      gridHeight: gh,
      cells: pixelsToCells(pixels, pw, ph, gw, gh, opts.renderMode, threshold, asciiCharset),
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
    cells: pixelsToCells(pixels, pw, ph, gw, gh, opts.renderMode, threshold, asciiCharset),
  };
}
