import { CellBuffer } from '../buffer/cellBuffer.js';
import type { ColorMode } from '../buffer/color.js';
import type { FreeformElement, FreeformScene } from '../ir/freeform.js';
import { renderMonolineBanner } from './bannerFont.js';

const SPARK_BLOCKS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'] as const;

export function renderFreeformElement(buffer: CellBuffer, el: FreeformElement, sceneBg: string): void {
  const bg = el.bg;
  const fg = el.fg || '#f2dace';
  const rect = { x: el.x, y: el.y, width: el.width, height: el.height };

  if (bg) {
    buffer.fillRect(rect, ' ', { fg, bg });
  }

  // Optional outer border frame on any element
  if (el.border && el.border !== 'none' && el.width >= 2 && el.height >= 2) {
    buffer.drawBox(
      rect,
      el.border,
      { fg, bg: bg ?? sceneBg },
      el.title,
      el.align,
      { fg, bg: bg ?? sceneBg, bold: true },
    );
  }

  const b = el.border && el.border !== 'none' && el.width >= 2 && el.height >= 2 ? 1 : 0;
  const ix = el.x + b;
  const iy = el.y + b;
  const iw = Math.max(0, el.width - 2 * b);
  const ih = Math.max(0, el.height - 2 * b);
  if (iw <= 0 || ih <= 0) return;

  switch (el.kind) {
    case 'box':
      // Pure frame / container with optional centered label
      if (el.text) {
        const midY = iy + Math.floor((ih - 1) / 2);
        buffer.drawText(ix, midY, el.text, iw, { fg, bg: bg ?? sceneBg, bold: el.bold }, el.align);
      }
      break;

    case 'line': {
      const style = el.lineStyle ?? 'thin';
      if (el.orientation === 'vertical') {
        const glyph = style === 'double' ? '║' : style === 'dashed' ? '┆' : '│';
        for (let y = 0; y < ih; y++) {
          buffer.set(ix, iy + y, { char: glyph, fg, bg: bg ?? sceneBg });
        }
      } else {
        const glyph = style === 'double' ? '═' : style === 'dashed' ? '┄' : '─';
        for (let x = 0; x < iw; x++) {
          buffer.set(ix + x, iy, { char: glyph, fg, bg: bg ?? sceneBg });
        }
      }
      break;
    }

    case 'text': {
      const lines = (el.text ?? '').split('\n');
      for (let i = 0; i < lines.length && i < ih; i++) {
        buffer.drawText(
          ix,
          iy + i,
          lines[i]!,
          iw,
          {
            fg,
            bg: bg ?? sceneBg,
            bold: el.bold,
            italic: el.italic,
            underline: el.underline,
          },
          el.align,
        );
      }
      break;
    }

    case 'banner':
    case 'image': {
      const style = el.kind === 'image' ? 'half_block' : (el.bannerStyle ?? 'monoline');
      if (style === 'monoline' && el.kind === 'banner') {
        const rows = renderMonolineBanner(el.text || 'TUICRAFT');
        const startY = iy + Math.max(0, Math.floor((ih - 3) / 2));
        for (let r = 0; r < 3 && startY + r < iy + ih; r++) {
          buffer.drawText(ix, startY + r, rows[r]!, iw, { fg, bg: bg ?? sceneBg }, el.align);
        }
        break;
      }

      // Baked deterministic cell grid for Braille / Half-Block banners & images
      const gw = el.gridWidth ?? 0;
      const gh = el.gridHeight ?? 0;
      if (el.cells && gw > 0 && gh > 0 && el.cells.length >= gw * gh) {
        const ox = ix + Math.max(0, Math.floor((iw - gw) / 2));
        const oy = iy + Math.max(0, Math.floor((ih - gh) / 2));
        for (let y = 0; y < gh && oy + y < iy + ih; y++) {
          for (let x = 0; x < gw && ox + x < ix + iw; x++) {
            const c = el.cells[y * gw + x];
            if (!c || c.char === ' ') continue;
            buffer.set(ox + x, oy + y, {
              char: c.char,
              fg: c.fg,
              bg: c.bg ?? bg ?? sceneBg,
            });
          }
        }
      } else {
        const midY = iy + Math.floor((ih - 1) / 2);
        const placeholder = el.kind === 'image' ? '[ upload image ]' : (el.text || 'banner');
        buffer.drawText(ix, midY, placeholder, iw, { fg, bg: bg ?? sceneBg }, 'center');
      }
      break;
    }

    case 'slider': {
      const val = Math.max(0, Math.min(100, el.value ?? 35));
      const mode = el.sliderStyle ?? 'dot';
      const rowY = iy + Math.floor((ih - 1) / 2);
      const pos = Math.max(0, Math.min(iw - 1, Math.round(((iw - 1) * val) / 100)));

      if (mode === 'dot') {
        for (let x = 0; x < iw; x++) {
          if (x === pos) {
            buffer.set(ix + x, rowY, { char: '●', fg: '#f2dace', bg: bg ?? sceneBg, bold: true });
          } else {
            buffer.set(ix + x, rowY, {
              char: '─',
              fg: x < pos ? fg : '#4a2634',
              bg: bg ?? sceneBg,
            });
          }
        }
      } else {
        const filled = Math.round((iw * val) / 100);
        const fillChar = mode === 'shade' ? '▓' : mode === 'thin' ? '━' : '█';
        const emptyChar = mode === 'thin' ? '─' : '░';
        for (let x = 0; x < iw; x++) {
          buffer.set(ix + x, rowY, {
            char: x < filled ? fillChar : emptyChar,
            fg: x < filled ? fg : '#3d2831',
            bg: bg ?? sceneBg,
          });
        }
      }
      break;
    }

    case 'list': {
      const items = el.items ?? ['Item one', 'Item two', 'Item three'];
      const sym = el.highlightSymbol ?? '▸ ';
      const sel = Math.max(0, Math.min(Math.max(0, items.length - 1), el.selectedIndex ?? 0));
      for (let i = 0; i < items.length && i < ih; i++) {
        const isSel = i === sel;
        const prefix = isSel ? sym : ' '.repeat(sym.length);
        buffer.drawText(ix, iy + i, `${prefix}${items[i]}`, iw, {
          fg: isSel ? '#ffffff' : fg,
          bg: bg ?? sceneBg,
          bold: isSel,
        });
      }
      break;
    }

    case 'sparkline': {
      const data = el.data ?? [18, 32, 24, 56, 72, 48, 84, 62, 40, 68, 76, 52];
      const maxVal = Math.max(1, ...data);
      const shown = data.slice(-iw);
      for (let i = 0; i < shown.length; i++) {
        const ratio = Math.max(0, Math.min(1, (shown[i] ?? 0) / maxVal));
        const eighths = Math.round(ratio * ih * 8);
        for (let r = 0; r < ih; r++) {
          const y = iy + ih - 1 - r;
          const lvl = Math.max(0, Math.min(8, eighths - r * 8));
          if (lvl > 0) {
            buffer.set(ix + i, y, { char: SPARK_BLOCKS[lvl - 1]!, fg, bg: bg ?? sceneBg });
          }
        }
      }
      break;
    }
  }
}

export function renderFreeformScene(
  scene: FreeformScene,
  colorMode: ColorMode = 'truecolor',
): CellBuffer {
  const buffer = new CellBuffer(scene.width, scene.height, '#f2dace', scene.background);
  for (const el of scene.elements) {
    renderFreeformElement(buffer, el, scene.background);
  }
  if (colorMode !== 'truecolor') {
    buffer.applyDegradation(colorMode);
  }
  return buffer;
}
