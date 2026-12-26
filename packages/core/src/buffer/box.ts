import type { BorderStyle } from '../ir/schema.js';

export interface BoxGlyphSet {
  topLeft: string;
  topRight: string;
  bottomLeft: string;
  bottomRight: string;
  horizontal: string;
  vertical: string;
}

export const BOX_GLYPHS: Record<Exclude<BorderStyle, 'none'>, BoxGlyphSet> = {
  single: {
    topLeft: '┌',
    topRight: '┐',
    bottomLeft: '└',
    bottomRight: '┘',
    horizontal: '─',
    vertical: '│',
  },
  rounded: {
    topLeft: '╭',
    topRight: '╮',
    bottomLeft: '╰',
    bottomRight: '╯',
    horizontal: '─',
    vertical: '│',
  },
  double: {
    topLeft: '╔',
    topRight: '╗',
    bottomLeft: '╚',
    bottomRight: '╝',
    horizontal: '═',
    vertical: '║',
  },
  ascii: {
    topLeft: '+',
    topRight: '+',
    bottomLeft: '+',
    bottomRight: '+',
    horizontal: '-',
    vertical: '|',
  },
};

const BOX_CHAR_SET = new Set<string>([
  '┌', '┐', '└', '┘',
  '╭', '╮', '╰', '╯',
  '─', '│',
  '╔', '╗', '╚', '╝',
  '═', '║',
  '├', '┤', '┬', '┴', '┼',
  '╠', '╣', '╦', '╩', '╬',
]);

export function isBoxDrawingChar(ch: string): boolean {
  return BOX_CHAR_SET.has(ch);
}
