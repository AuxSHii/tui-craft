import { describe, expect, it } from 'vitest';
import { isBoxDrawingChar } from './box.js';
import { CellBuffer } from './cellBuffer.js';
import { downsampleColor, parseColor, rgbToAnsi16, rgbToAnsi256, toAsciiFallback } from './color.js';

describe('buffer/CellBuffer & color downsampler', () => {
  it('supports set, get, fillRect, and bounds safety', () => {
    const buf = new CellBuffer(10, 4, '#ffffff', '#000000');
    buf.set(2, 1, { char: 'X', fg: '#ff0000', bold: true });
    buf.set(-5, 99, { char: '!' }); // out of bounds safely ignored

    expect(buf.get(2, 1)).toEqual({
      char: 'X',
      fg: '#ff0000',
      bg: '#000000',
      bold: true,
      italic: false,
      underline: false,
    });
    expect(buf.get(99, 0)).toBeUndefined();

    buf.fillRect({ x: 0, y: 3, width: 10, height: 1 }, '=', { fg: '#00ff00' });
    expect(buf.toPlainString().split('\n')[3]).toBe('==========');
  });

  it('draws boxes with embedded bold titles across border styles', () => {
    const buf = new CellBuffer(16, 4);
    buf.drawBox({ x: 0, y: 0, width: 16, height: 4 }, 'rounded', { fg: '#7aa2f7' }, 'Art');
    const lines = buf.toPlainString().split('\n');
    expect(lines[0]).toBe('╭─ Art ────────╮');
    expect(lines[1]).toBe('│              │');
    expect(lines[2]).toBe('│              │');
    expect(lines[3]).toBe('╰──────────────╯');
    expect(buf.get(3, 0)?.bold).toBe(true);
    expect(isBoxDrawingChar('╭')).toBe(true);
    expect(isBoxDrawingChar('A')).toBe(false);
  });

  it('clips and aligns text with drawText', () => {
    const buf = new CellBuffer(12, 3);
    buf.drawText(1, 0, 'hello', 10, {}, 'center');
    buf.drawText(1, 1, 'end', 10, {}, 'right');
    buf.drawText(1, 2, 'superlongtext', 5, {}, 'left');

    const lines = buf.toPlainString().split('\n');
    expect(lines[0]).toBe('   hello    ');
    expect(lines[1]).toBe('        end ');
    expect(lines[2]).toBe(' super      ');
  });

  it('downsamples colors across truecolor, ansi256, ansi16, and ascii', () => {
    expect(parseColor('#7aa2f7')).toEqual({ r: 122, g: 162, b: 247 });
    expect(parseColor('#f0a')).toEqual({ r: 255, g: 0, b: 170 });
    expect(parseColor('cyan')).toEqual({ r: 0, g: 170, b: 170 });

    const c256 = rgbToAnsi256({ r: 122, g: 162, b: 247 });
    expect(c256.index).toBeGreaterThanOrEqual(16);
    expect(c256.index).toBeLessThanOrEqual(255);

    expect(rgbToAnsi16({ r: 250, g: 80, b: 80 }).name).toBe('bright-red');
    expect(downsampleColor('#7aa2f7', 'truecolor')).toBe('#7aa2f7');
    expect(downsampleColor('#7aa2f7', 'ascii', 'fg')).toBe('#d4d4d4');
    expect(downsampleColor('#1a1b26', 'ascii', 'bg')).toBe('#000000');
  });

  it('degrades box-drawing, half-blocks, sparklines, and braille to ASCII', () => {
    const buf = new CellBuffer(12, 3);
    buf.drawBox({ x: 0, y: 0, width: 12, height: 3 }, 'double', { fg: '#ffaa00' }, 'OK');
    buf.drawText(1, 1, '▀▄█░⣿⠁', 10);
    buf.applyDegradation('ascii');

    const lines = buf.toPlainString().split('\n');
    expect(lines[0]).toBe('+= OK =====+');
    expect(lines[1]).toBe('|^_#.#.    |');
    expect(lines[2]).toBe('+==========+');
    expect(toAsciiFallback('⣿')).toBe('#');
    expect(toAsciiFallback('⠁')).toBe('.');
  });

  it('dims cells inside dimRect for modal backdrops', () => {
    const buf = new CellBuffer(4, 2, '#ffffff', '#646464');
    buf.dimRect({ x: 0, y: 0, width: 2, height: 1 }, 0.5);
    expect(buf.get(0, 0)?.fg).toBe('#808080');
    expect(buf.get(0, 0)?.bg).toBe('#323232');
    expect(buf.get(3, 1)?.fg).toBe('#ffffff');
  });
});
