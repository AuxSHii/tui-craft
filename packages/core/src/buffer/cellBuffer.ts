import type { Alignment, BorderStyle } from '../ir/schema.js';
import type { Rect } from '../layout/solver.js';
import { BOX_GLYPHS } from './box.js';
import { dimColor, downsampleColor, toAsciiFallback, type ColorMode } from './color.js';

export interface Cell {
  char: string;
  fg: string;
  bg: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export interface CellStyle {
  fg?: string;
  bg?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

export interface CellPatch extends CellStyle {
  char?: string;
}

export class CellBuffer {
  readonly width: number;
  readonly height: number;
  readonly cells: Cell[];

  constructor(width: number, height: number, defaultFg = '#c0caf5', defaultBg = '#1a1b26') {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    const total = this.width * this.height;
    this.cells = new Array<Cell>(total);
    for (let i = 0; i < total; i++) {
      this.cells[i] = {
        char: ' ',
        fg: defaultFg,
        bg: defaultBg,
        bold: false,
        italic: false,
        underline: false,
      };
    }
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  private index(x: number, y: number): number {
    return y * this.width + x;
  }

  set(x: number, y: number, patch: CellPatch): void {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (!this.inBounds(ix, iy)) return;
    const cell = this.cells[this.index(ix, iy)]!;
    if (patch.char !== undefined) {
      const first = Array.from(patch.char)[0];
      cell.char = first ?? ' ';
    }
    if (patch.fg !== undefined) cell.fg = patch.fg;
    if (patch.bg !== undefined) cell.bg = patch.bg;
    if (patch.bold !== undefined) cell.bold = patch.bold;
    if (patch.italic !== undefined) cell.italic = patch.italic;
    if (patch.underline !== undefined) cell.underline = patch.underline;
  }

  get(x: number, y: number): Cell | undefined {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (!this.inBounds(ix, iy)) return undefined;
    return this.cells[this.index(ix, iy)];
  }

  clear(fg = '#c0caf5', bg = '#1a1b26'): void {
    for (let i = 0; i < this.cells.length; i++) {
      const cell = this.cells[i]!;
      cell.char = ' ';
      cell.fg = fg;
      cell.bg = bg;
      cell.bold = false;
      cell.italic = false;
      cell.underline = false;
    }
  }

  fillRect(rect: Rect, char = ' ', style: CellStyle = {}): void {
    const x0 = Math.max(0, Math.floor(rect.x));
    const y0 = Math.max(0, Math.floor(rect.y));
    const x1 = Math.min(this.width, Math.floor(rect.x + rect.width));
    const y1 = Math.min(this.height, Math.floor(rect.y + rect.height));
    const glyph = Array.from(char)[0] ?? ' ';

    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const cell = this.cells[this.index(x, y)]!;
        cell.char = glyph;
        if (style.fg !== undefined) cell.fg = style.fg;
        if (style.bg !== undefined) cell.bg = style.bg;
        if (style.bold !== undefined) cell.bold = style.bold;
        if (style.italic !== undefined) cell.italic = style.italic;
        if (style.underline !== undefined) cell.underline = style.underline;
      }
    }
  }

  drawText(
    x: number,
    y: number,
    text: string,
    maxWidth: number,
    style: CellStyle = {},
    align: Alignment = 'left',
  ): number {
    const iy = Math.floor(y);
    const width = Math.floor(maxWidth);
    if (iy < 0 || iy >= this.height || width <= 0) return 0;

    const chars = Array.from(text.replace(/\r?\n/g, ' '));
    const clipped = chars.length > width ? chars.slice(0, width) : chars;
    let startX = Math.floor(x);
    if (align === 'center') {
      startX += Math.floor((width - clipped.length) / 2);
    } else if (align === 'right') {
      startX += width - clipped.length;
    }

    const minX = Math.floor(x);
    const maxX = minX + width;
    for (let i = 0; i < clipped.length; i++) {
      const cx = startX + i;
      if (cx < minX || cx >= maxX || cx < 0 || cx >= this.width) continue;
      const cell = this.cells[this.index(cx, iy)]!;
      cell.char = clipped[i]!;
      if (style.fg !== undefined) cell.fg = style.fg;
      if (style.bg !== undefined) cell.bg = style.bg;
      if (style.bold !== undefined) cell.bold = style.bold;
      if (style.italic !== undefined) cell.italic = style.italic;
      if (style.underline !== undefined) cell.underline = style.underline;
    }

    return clipped.length;
  }

  drawBox(
    rect: Rect,
    border: BorderStyle,
    style: CellStyle = {},
    title?: string,
    titleAlign: Alignment = 'left',
    titleStyle?: CellStyle,
  ): void {
    if (border === 'none' || rect.width < 2 || rect.height < 2) return;
    const g = BOX_GLYPHS[border];
    const x0 = Math.floor(rect.x);
    const y0 = Math.floor(rect.y);
    const x1 = x0 + Math.floor(rect.width) - 1;
    const y1 = y0 + Math.floor(rect.height) - 1;

    this.set(x0, y0, { char: g.topLeft, ...style });
    this.set(x1, y0, { char: g.topRight, ...style });
    this.set(x0, y1, { char: g.bottomLeft, ...style });
    this.set(x1, y1, { char: g.bottomRight, ...style });

    for (let x = x0 + 1; x < x1; x++) {
      this.set(x, y0, { char: g.horizontal, ...style });
      this.set(x, y1, { char: g.horizontal, ...style });
    }
    for (let y = y0 + 1; y < y1; y++) {
      this.set(x0, y, { char: g.vertical, ...style });
      this.set(x1, y, { char: g.vertical, ...style });
    }

    if (title && title.length > 0 && rect.width > 4) {
      const padded = ` ${title} `;
      const maxTitleWidth = rect.width - 4;
      const chars = Array.from(padded);
      const clipped = chars.length > maxTitleWidth ? chars.slice(0, maxTitleWidth) : chars;
      let tx = x0 + 2;
      if (titleAlign === 'center') {
        tx = x0 + Math.floor((rect.width - clipped.length) / 2);
      } else if (titleAlign === 'right') {
        tx = x1 - 1 - clipped.length;
      }
      const effectiveTitleStyle: CellStyle = titleStyle ?? { ...style, bold: true };
      for (let i = 0; i < clipped.length; i++) {
        this.set(tx + i, y0, { char: clipped[i]!, ...effectiveTitleStyle });
      }
    }
  }

  dimRect(rect: Rect, factor = 0.42): void {
    const x0 = Math.max(0, Math.floor(rect.x));
    const y0 = Math.max(0, Math.floor(rect.y));
    const x1 = Math.min(this.width, Math.floor(rect.x + rect.width));
    const y1 = Math.min(this.height, Math.floor(rect.y + rect.height));
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const cell = this.cells[this.index(x, y)]!;
        cell.fg = dimColor(cell.fg, factor);
        cell.bg = dimColor(cell.bg, factor);
      }
    }
  }

  applyDegradation(mode: ColorMode): void {
    if (mode === 'truecolor') return;
    for (let i = 0; i < this.cells.length; i++) {
      const cell = this.cells[i]!;
      cell.fg = downsampleColor(cell.fg, mode, 'fg');
      cell.bg = downsampleColor(cell.bg, mode, 'bg');
      if (mode === 'ascii') {
        cell.char = toAsciiFallback(cell.char);
      }
    }
  }

  clone(): CellBuffer {
    const copy = new CellBuffer(this.width, this.height);
    for (let i = 0; i < this.cells.length; i++) {
      copy.cells[i] = { ...this.cells[i]! };
    }
    return copy;
  }

  toPlainString(): string {
    const lines: string[] = [];
    for (let y = 0; y < this.height; y++) {
      let row = '';
      for (let x = 0; x < this.width; x++) {
        row += this.cells[this.index(x, y)]!.char;
      }
      lines.push(row);
    }
    return lines.join('\n');
  }
}
