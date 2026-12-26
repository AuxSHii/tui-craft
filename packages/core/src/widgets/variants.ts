import type { WidgetNode } from '../ir/schema.js';

export interface WidgetVariantOption {
  id: string;
  label: string;
}

export const WIDGET_VARIANTS: Partial<Record<WidgetNode['kind'], WidgetVariantOption[]>> = {
  statusbar: [
    { id: 'powerline', label: 'Powerline' },
    { id: 'chips', label: 'Minimal chips' },
    { id: 'split', label: 'Split bar' },
    { id: 'vim', label: 'Classic Vim' },
  ],
  gauge: [
    { id: 'solid', label: 'Solid block' },
    { id: 'shade', label: 'Shade bar' },
    { id: 'line', label: 'Thin line' },
    { id: 'segmented', label: 'Segmented' },
  ],
  tabs: [
    { id: 'pill', label: 'Pill' },
    { id: 'underline', label: 'Underline' },
    { id: 'bracket', label: 'Bracket' },
    { id: 'slash', label: 'Slash' },
  ],
  list: [
    { id: 'arrow', label: 'Arrow' },
    { id: 'bar', label: 'Accent bar' },
    { id: 'dot', label: 'Bullet dot' },
    { id: 'inverse', label: 'Full inverse' },
  ],
  table: [
    { id: 'minimal', label: 'Minimal' },
    { id: 'striped', label: 'Striped' },
    { id: 'lined', label: 'Header rule' },
  ],
  sparkline: [
    { id: 'blocks', label: 'Blocks' },
    { id: 'thin', label: 'Slim bars' },
    { id: 'braille', label: 'Braille dots' },
  ],
  block: [
    { id: 'clean', label: 'Clean' },
    { id: 'tinted', label: 'Soft fill' },
    { id: 'header', label: 'Header band' },
  ],
};

export function getVariant(widget: WidgetNode, fallback: string): string {
  const v = widget.props['variant'];
  return typeof v === 'string' && v.length > 0 ? v : fallback;
}
