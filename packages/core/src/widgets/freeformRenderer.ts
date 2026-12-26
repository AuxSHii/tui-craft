import { CellBuffer } from '../buffer/cellBuffer.js';
import type { ColorMode } from '../buffer/color.js';
import type { FreeformElement, FreeformScene } from '../ir/freeform.js';
import { renderStyledBanner } from './bannerFont.js';

const SPARK_BLOCKS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'] as const;

export function renderFreeformElement(buffer: CellBuffer, el: FreeformElement, sceneBg: string): void {
  const bg = el.bg;
  const fg = el.fg || '#f2dace';
  const rect = { x: el.x, y: el.y, width: el.width, height: el.height };

  if (bg) {
    buffer.fillRect(rect, ' ', { fg, bg });
  }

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
          { fg, bg: bg ?? sceneBg, bold: el.bold, italic: el.italic, underline: el.underline },
          el.align,
        );
      }
      break;
    }

    case 'badge': {
      const mode = el.variant ?? 'solid';
      const raw = el.text ?? 'LIVE';
      const midY = iy + Math.floor((ih - 1) / 2);
      if (mode === 'dot') {
        buffer.drawText(ix, midY, `● ${raw}`, iw, { fg, bg: bg ?? sceneBg, bold: true }, el.align);
      } else if (mode === 'bracket') {
        buffer.drawText(ix, midY, `[${raw.toUpperCase()}]`, iw, { fg, bg: bg ?? sceneBg, bold: true }, el.align);
      } else if (mode === 'arrow') {
        buffer.drawText(ix, midY, `▸ ${raw}`, iw, { fg, bg: bg ?? sceneBg, bold: true }, el.align);
      } else if (mode === 'outline') {
        buffer.drawText(ix, midY, `(${raw})`, iw, { fg, bg: bg ?? sceneBg, bold: true }, el.align);
      } else {
        buffer.drawText(ix, midY, ` ${raw} `, iw, { fg, bg: bg ?? sceneBg, bold: true }, el.align);
      }
      break;
    }

    case 'input': {
      const mode = el.variant ?? 'prompt';
      const midY = iy + Math.floor((ih - 1) / 2);
      const val = el.text || el.placeholder || 'Search…';
      const isPlaceholder = !el.text;
      const prefix = mode === 'slash' ? '/ ' : mode === 'pill' ? '⌘K ' : '› ';
      const text = mode === 'cursor' ? `${prefix}${val}│` : `${prefix}${val}`;
      buffer.drawText(
        ix + 1,
        midY,
        text,
        Math.max(0, iw - 2),
        { fg: isPlaceholder ? '#8b787d' : fg, bg: bg ?? sceneBg, italic: isPlaceholder },
        'left',
      );
      break;
    }

    case 'statusbar': {
      const mode = el.variant ?? 'powerline';
      const label = el.text || 'NORMAL';
      const hints = el.items && el.items.length > 0 ? el.items : ['j/k Move', '? Help', 'q Quit'];
      const rowY = iy + Math.floor((ih - 1) / 2);
      const barBg = bg ?? (mode === 'minimal' ? sceneBg : '#181418');
      if (mode !== 'minimal') {
        buffer.fillRect({ x: ix, y: rowY, width: iw, height: 1 }, ' ', { fg, bg: barBg });
      }
      if (mode === 'vim') {
        buffer.drawText(ix, rowY, ` -- ${label.toUpperCase()} -- `, iw, { fg, bg: barBg, bold: true });
        buffer.drawText(ix, rowY, hints.join('   '), iw, { fg: '#9e8b90', bg: barBg }, 'right');
      } else if (mode === 'chips') {
        let cx = ix;
        const badge = ` ${label} `;
        buffer.drawText(cx, rowY, badge, iw, { fg: '#0b0b0c', bg: fg, bold: true });
        cx += badge.length + 2;
        for (const h of hints) {
          if (cx >= ix + iw) break;
          const chip = ` ${h} `;
          buffer.drawText(cx, rowY, chip, ix + iw - cx, { fg: '#e5d8d5', bg: '#261f24' });
          cx += chip.length + 1;
        }
      } else if (mode === 'minimal') {
        buffer.drawText(ix, rowY, hints.join('   ·   '), iw, { fg, bg: barBg }, el.align);
      } else {
        // powerline
        const left = ` ${label} `;
        buffer.drawText(ix, rowY, left, iw, { fg: '#0b0b0c', bg: fg, bold: true });
        const arrowX = ix + left.length;
        if (arrowX < ix + iw) {
          buffer.set(arrowX, rowY, { char: '', fg, bg: barBg });
        }
        buffer.drawText(
          arrowX + 2,
          rowY,
          hints.join('   '),
          Math.max(0, iw - left.length - 2),
          { fg: '#d4c3c1', bg: barBg },
        );
      }
      break;
    }

    case 'tabs': {
      const items = el.items && el.items.length > 0 ? el.items : ['Home', 'Logs', 'Config'];
      const activeIdx = Math.max(0, Math.min(items.length - 1, el.activeIndex ?? 0));
      const mode = el.variant ?? 'underline';
      let cx = ix;
      const limit = ix + iw;
      items.forEach((tab, idx) => {
        if (cx >= limit) return;
        const active = idx === activeIdx;
        if (mode === 'pill') {
          const label = ` ${tab} `;
          buffer.drawText(cx, iy, label, limit - cx, {
            fg: active ? (bg ?? sceneBg) : '#8f757a',
            bg: active ? fg : (bg ?? sceneBg),
            bold: active,
          });
          cx += label.length + 1;
        } else if (mode === 'bracket') {
          const label = active ? `[${tab}]` : ` ${tab} `;
          buffer.drawText(cx, iy, label, limit - cx, {
            fg: active ? fg : '#8f757a',
            bg: bg ?? sceneBg,
            bold: active,
          });
          cx += label.length + 1;
        } else if (mode === 'slash') {
          const label = ` ${tab} `;
          buffer.drawText(cx, iy, label, limit - cx, {
            fg: active ? fg : '#8f757a',
            bg: bg ?? sceneBg,
            bold: active,
          });
          cx += label.length;
          if (idx < items.length - 1 && cx < limit) {
            buffer.drawText(cx, iy, '/', limit - cx, { fg: '#4c3842', bg: bg ?? sceneBg });
            cx += 1;
          }
        } else {
          const label = ` ${tab} `;
          buffer.drawText(cx, iy, label, limit - cx, {
            fg: active ? '#f2dace' : '#8f757a',
            bg: bg ?? sceneBg,
            bold: active,
            underline: active,
          });
          cx += label.length + 1;
        }
      });
      break;
    }

    case 'table': {
      const headers = el.columns && el.columns.length > 0 ? el.columns : ['Name', 'Status', 'Value'];
      const rows = el.rows ?? ['api-1 | running | 14%', 'worker | idle | 2%'];
      const mode = el.variant ?? 'lined';
      const colW = Math.max(4, Math.floor(iw / headers.length));

      headers.forEach((h, i) => {
        const cw = i === headers.length - 1 ? iw - i * colW : colW - 1;
        buffer.drawText(ix + i * colW, iy, h, cw, { fg, bg: bg ?? sceneBg, bold: true });
      });

      let startY = iy + 1;
      if (mode === 'lined' && ih > 2) {
        for (let x = 0; x < iw; x++) {
          buffer.set(ix + x, iy + 1, { char: '─', fg: '#4a333e', bg: bg ?? sceneBg });
        }
        startY = iy + 2;
      }

      const sel = el.selectedIndex ?? 0;
      for (let r = 0; r < rows.length && startY + r < iy + ih; r++) {
        const isSel = r === sel;
        const isAlt = mode === 'striped' && r % 2 === 1;
        const rowBg = isSel ? '#24141d' : isAlt ? '#151014' : (bg ?? sceneBg);
        if (isSel || isAlt) {
          buffer.fillRect({ x: ix, y: startY + r, width: iw, height: 1 }, ' ', { fg, bg: rowBg });
        }
        const cells = rows[r]!.split('|').map((s) => s.trim());
        headers.forEach((_, i) => {
          const cw = i === headers.length - 1 ? iw - i * colW : colW - 1;
          buffer.drawText(ix + i * colW, startY + r, cells[i] ?? '', cw, {
            fg: isSel ? '#f2dace' : '#cbb0b0',
            bg: rowBg,
            bold: isSel,
          });
        });
      }
      break;
    }

    case 'banner':
    case 'image': {
      const style = el.kind === 'image' ? 'half_block' : (el.bannerStyle ?? 'monoline');
      if (el.kind === 'banner' && style !== 'braille' && style !== 'half_block' && style !== 'ascii') {
        const rows = renderStyledBanner(el.text || 'TUICRAFT', style);
        const startY = iy + Math.max(0, Math.floor((ih - rows.length) / 2));
        for (let r = 0; r < rows.length && startY + r < iy + ih; r++) {
          buffer.drawText(ix, startY + r, rows[r]!, iw, { fg, bg: bg ?? sceneBg }, el.align);
        }
        break;
      }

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
            buffer.set(ix + x, rowY, { char: '─', fg: x < pos ? fg : '#4a2634', bg: bg ?? sceneBg });
          }
        }
      } else if (mode === 'brackets') {
        const innerW = Math.max(1, iw - 2);
        const fillW = Math.round((innerW * val) / 100);
        buffer.set(ix, rowY, { char: '[', fg: '#7d696e', bg: bg ?? sceneBg });
        buffer.set(ix + iw - 1, rowY, { char: ']', fg: '#7d696e', bg: bg ?? sceneBg });
        for (let x = 0; x < innerW; x++) {
          const ch = x < fillW - 1 ? '=' : x === fillW - 1 ? '>' : '-';
          buffer.set(ix + 1 + x, rowY, { char: ch, fg: x < fillW ? fg : '#3f2c34', bg: bg ?? sceneBg });
        }
      } else if (mode === 'eq') {
        const eqChars = ['▁', '▂', '▃', '▅', '▇', '▆', '▄', '▂', '▃', '▆', '█', '▅'];
        for (let x = 0; x < iw; x++) {
          const ch = eqChars[(x * 3 + Math.round(val)) % eqChars.length]!;
          buffer.set(ix + x, rowY, { char: ch, fg: x <= pos ? fg : '#3b2830', bg: bg ?? sceneBg });
        }
      } else {
        const filled = Math.round((iw * val) / 100);
        const fillChar =
          mode === 'shade' ? '▓' : mode === 'thin' ? '━' : mode === 'segmented' ? '▰' : '█';
        const emptyChar = mode === 'thin' ? '─' : mode === 'segmented' ? '▱' : '░';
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
      const mode = el.variant ?? 'arrow';
      const items = el.items ?? ['Item one', 'Item two', 'Item three'];
      const sym = el.highlightSymbol ?? '▸ ';
      const sel = Math.max(0, Math.min(Math.max(0, items.length - 1), el.selectedIndex ?? 0));
      for (let i = 0; i < items.length && i < ih; i++) {
        const isSel = i === sel;
        const label = items[i]!;
        if (mode === 'bar') {
          buffer.drawText(ix, iy + i, isSel ? '▎ ' : '  ', iw, { fg, bg: bg ?? sceneBg, bold: true });
          buffer.drawText(ix + 2, iy + i, label, Math.max(0, iw - 2), {
            fg: isSel ? '#ffffff' : fg,
            bg: bg ?? sceneBg,
            bold: isSel,
          });
        } else if (mode === 'dot') {
          buffer.drawText(ix, iy + i, `${isSel ? '●' : '○'} ${label}`, iw, {
            fg: isSel ? fg : '#a99194',
            bg: bg ?? sceneBg,
            bold: isSel,
          });
        } else if (mode === 'numbered') {
          const idx = String(i + 1).padStart(2, '0');
          buffer.drawText(ix, iy + i, `${idx}  ${label}`, iw, {
            fg: isSel ? fg : '#a99194',
            bg: bg ?? sceneBg,
            bold: isSel,
          });
        } else {
          const prefix = isSel ? sym : ' '.repeat(sym.length);
          buffer.drawText(ix, iy + i, `${prefix}${label}`, iw, {
            fg: isSel ? '#ffffff' : fg,
            bg: bg ?? sceneBg,
            bold: isSel,
          });
        }
      }
      break;
    }

    case 'sparkline': {
      const mode = el.variant ?? 'blocks';
      const data = el.data ?? [18, 32, 24, 56, 72, 48, 84, 62, 40, 68, 76, 52];
      const maxVal = Math.max(1, ...data);
      const shown = data.slice(-iw);
      for (let i = 0; i < shown.length; i++) {
        const ratio = Math.max(0, Math.min(1, (shown[i] ?? 0) / maxVal));
        if (mode === 'dots' || mode === 'braille') {
          const y = iy + ih - 1 - Math.round(ratio * (ih - 1));
          buffer.set(ix + i, y, { char: mode === 'braille' ? '⣿' : '•', fg, bg: bg ?? sceneBg });
          continue;
        }
        const eighths = Math.round(ratio * ih * 8);
        for (let r = 0; r < ih; r++) {
          const y = iy + ih - 1 - r;
          const lvl = Math.max(0, Math.min(8, eighths - r * 8));
          if (lvl > 0) {
            buffer.set(ix + i, y, {
              char: mode === 'thin' ? '┃' : SPARK_BLOCKS[lvl - 1]!,
              fg,
              bg: bg ?? sceneBg,
            });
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
