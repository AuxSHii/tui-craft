import {
  CellBuffer,
  resolveLayoutTree,
  resolveModalRect,
  type ModalLayer,
  type Rect,
  type ResolvedLayout,
  type TuiScene,
  type WidgetNode,
} from '@tuicraft/core';
import { PREVIEW_THEMES } from './themes';

export interface PreviewFrame {
  buffer: CellBuffer;
  layout: ResolvedLayout;
  modalRect: Rect | null;
  activeModal: ModalLayer | null;
}

const SPARK_BARS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'] as const;

function readStringArrayProp(widget: WidgetNode, scene: TuiScene, propKey: string): string[] {
  if (widget.bind && scene.state[widget.bind]?.type === 'string[]') {
    return scene.state[widget.bind]!.mock as string[];
  }
  const val = widget.props[propKey];
  if (Array.isArray(val) && val.every((x) => typeof x === 'string')) return val;
  return [];
}

function readNumberArrayProp(widget: WidgetNode, scene: TuiScene, propKey: string): number[] {
  if (widget.bind && scene.state[widget.bind]?.type === 'number[]') {
    return scene.state[widget.bind]!.mock as number[];
  }
  const val = widget.props[propKey];
  if (Array.isArray(val) && val.every((x) => typeof x === 'number')) return val;
  return [];
}

function drawWidgetPreview(
  buffer: CellBuffer,
  widget: WidgetNode,
  rect: Rect,
  inner: Rect,
  scene: TuiScene,
  focused: boolean,
): void {
  const theme = PREVIEW_THEMES[scene.theme];
  const bg = widget.bg ?? theme.bg;
  const fg = widget.fg ?? theme.fg;
  const borderCol = focused ? theme.borderFocused : (widget.borderColor ?? theme.border);

  buffer.fillRect(rect, ' ', { fg, bg });
  buffer.drawBox(
    rect,
    widget.border,
    { fg: borderCol, bg },
    widget.title,
    widget.titleAlign,
    { fg: focused ? theme.borderFocused : theme.accent, bg, bold: true },
  );

  if (inner.width <= 0 || inner.height <= 0) return;

  switch (widget.kind) {
    case 'tabs': {
      const items = readStringArrayProp(widget, scene, 'tabs');
      const activeIdx =
        widget.bind && scene.state[widget.bind]?.type === 'number'
          ? (scene.state[widget.bind]!.mock as number)
          : 0;
      let cx = inner.x;
      const limit = inner.x + inner.width;
      items.forEach((tab, idx) => {
        if (cx >= limit) return;
        const active = idx === activeIdx;
        const chunk = ` ${tab} `;
        buffer.drawText(cx, inner.y, chunk, limit - cx, {
          fg: active ? theme.bg : theme.muted,
          bg: active ? theme.accent : bg,
          bold: active,
        });
        cx += chunk.length;
        if (idx < items.length - 1 && cx < limit) {
          buffer.drawText(cx, inner.y, ' │ ', limit - cx, { fg: theme.border, bg });
          cx += 3;
        }
      });
      break;
    }

    case 'list': {
      const items = readStringArrayProp(widget, scene, 'items');
      const sym = typeof widget.props['highlightSymbol'] === 'string' ? widget.props['highlightSymbol'] : '▸ ';
      const sel = typeof widget.props['selectedIndex'] === 'number' ? widget.props['selectedIndex'] : 0;
      for (let i = 0; i < items.length && i < inner.height; i++) {
        const y = inner.y + i;
        const isSel = i === sel;
        if (isSel) {
          buffer.fillRect({ x: inner.x, y, width: inner.width, height: 1 }, ' ', {
            fg: theme.selectionFg,
            bg: theme.selectionBg,
          });
        }
        const prefix = isSel ? sym : ' '.repeat(sym.length);
        buffer.drawText(inner.x, y, `${prefix}${items[i]}`, inner.width, {
          fg: isSel ? theme.selectionFg : fg,
          bg: isSel ? theme.selectionBg : bg,
          bold: isSel,
        });
      }
      break;
    }

    case 'table': {
      const cols = readStringArrayProp(widget, scene, 'columns');
      const headers = cols.length > 0 ? cols : ['Col 1', 'Col 2', 'Col 3'];
      const rows = readStringArrayProp(widget, scene, 'rows');
      const colW = Math.max(4, Math.floor(inner.width / headers.length));
      headers.forEach((h, i) => {
        buffer.drawText(inner.x + i * colW, inner.y, h, colW - 1, {
          fg: theme.accent,
          bg,
          bold: true,
        });
      });
      for (let r = 0; r < rows.length && r + 1 < inner.height; r++) {
        const parts = rows[r]!.split('|').map((p) => p.trim());
        parts.forEach((val, i) => {
          if (i >= headers.length) return;
          buffer.drawText(inner.x + i * colW, inner.y + 1 + r, val, colW - 1, {
            fg: r === 0 ? theme.selectionFg : fg,
            bg: r === 0 ? theme.selectionBg : bg,
          });
        });
      }
      break;
    }

    case 'sparkline': {
      const values = readNumberArrayProp(widget, scene, 'data');
      const maxVal =
        typeof widget.props['maxValue'] === 'number' ? widget.props['maxValue'] : Math.max(1, ...values);
      const col = widget.fg ?? theme.accentAlt;
      const shown = values.slice(-inner.width);
      for (let i = 0; i < shown.length; i++) {
        const ratio = Math.max(0, Math.min(1, (shown[i] ?? 0) / maxVal));
        const eighths = Math.round(ratio * inner.height * 8);
        for (let row = 0; row < inner.height; row++) {
          const y = inner.y + inner.height - 1 - row;
          const level = Math.max(0, Math.min(8, eighths - row * 8));
          if (level > 0) {
            buffer.set(inner.x + i, y, { char: SPARK_BARS[level - 1]!, fg: col, bg });
          }
        }
      }
      break;
    }

    case 'gauge': {
      const pct =
        widget.bind && scene.state[widget.bind]?.type === 'number'
          ? (scene.state[widget.bind]!.mock as number)
          : typeof widget.props['percent'] === 'number'
            ? widget.props['percent']
            : 50;
      const clamped = Math.max(0, Math.min(100, pct));
      const filled = Math.round((inner.width * clamped) / 100);
      const fillCol = widget.fg ?? theme.accent;
      const rowY = inner.y + Math.floor((inner.height - 1) / 2);
      for (let x = 0; x < inner.width; x++) {
        buffer.set(inner.x + x, rowY, {
          char: x < filled ? '█' : '░',
          fg: x < filled ? fillCol : theme.border,
          bg,
        });
      }
      const label = typeof widget.props['label'] === 'string' ? widget.props['label'] : '';
      const text = `${label ? `${label}  ` : ''}${Math.round(clamped)}%`;
      const startX = inner.x + Math.max(0, Math.floor((inner.width - text.length) / 2));
      for (let i = 0; i < text.length; i++) {
        const px = startX + i;
        if (px >= inner.x + inner.width) break;
        const over = px - inner.x < filled;
        buffer.set(px, rowY, {
          char: text[i]!,
          fg: over ? '#ffffff' : theme.fg,
          bg: over ? fillCol : bg,
          bold: true,
        });
      }
      break;
    }

    case 'statusbar': {
      buffer.fillRect(inner, ' ', { fg: theme.muted, bg: theme.surface });
      const mode =
        widget.bind && scene.state[widget.bind]?.type === 'string'
          ? (scene.state[widget.bind]!.mock as string)
          : 'READY';
      const badge = ` ${mode} `;
      buffer.drawText(inner.x, inner.y, badge, inner.width, {
        fg: theme.bg,
        bg: theme.accent,
        bold: true,
      });
      const rawHints = widget.props['hints'];
      if (Array.isArray(rawHints)) {
        let cx = inner.x + badge.length + 1;
        for (const h of rawHints) {
          if (cx >= inner.x + inner.width) break;
          if (typeof h === 'object' && h !== null && 'key' in h && 'label' in h) {
            const keyStr = ` ${String(h.key)} `;
            const lblStr = `${String(h.label)}  `;
            buffer.drawText(cx, inner.y, keyStr, inner.x + inner.width - cx, {
              fg: theme.accent,
              bg: theme.surface,
              bold: true,
            });
            cx += keyStr.length;
            buffer.drawText(cx, inner.y, lblStr, inner.x + inner.width - cx, {
              fg: theme.fg,
              bg: theme.surface,
            });
            cx += lblStr.length;
          }
        }
      }
      break;
    }

    case 'text': {
      const content =
        widget.bind && scene.state[widget.bind]?.type === 'string'
          ? (scene.state[widget.bind]!.mock as string)
          : typeof widget.props['content'] === 'string'
            ? widget.props['content']
            : '';
      const align =
        widget.props['align'] === 'center' || widget.props['align'] === 'right'
          ? widget.props['align']
          : 'left';
      const bold = widget.bold === true || widget.props['bold'] === true;
      const italic = widget.props['italic'] === true;
      const underline = widget.props['underline'] === true;
      const lines = content.split('\n');
      for (let i = 0; i < lines.length && i < inner.height; i++) {
        buffer.drawText(
          inner.x,
          inner.y + i,
          lines[i]!,
          inner.width,
          { fg, bg, bold, italic, underline },
          align,
        );
      }
      break;
    }

    case 'raster_art': {
      const text = typeof widget.props['text'] === 'string' ? widget.props['text'] : 'tuicraft';
      const sub = typeof widget.props['subtitle'] === 'string' ? widget.props['subtitle'] : '';
      const midY = inner.y + Math.floor(inner.height / 2);
      buffer.fillRect(inner, ' ', { fg, bg: theme.surface });
      buffer.drawText(
        inner.x,
        midY - (sub ? 1 : 0),
        text.toUpperCase(),
        inner.width,
        { fg: widget.fg ?? theme.accent, bg: theme.surface, bold: true },
        'center',
      );
      if (sub && midY + 1 < inner.y + inner.height) {
        buffer.drawText(
          inner.x,
          midY + 1,
          sub,
          inner.width,
          { fg: theme.muted, bg: theme.surface, italic: true },
          'center',
        );
      }
      break;
    }

    default: {
      const content = typeof widget.props['content'] === 'string' ? widget.props['content'] : '';
      if (content) {
        const midY = inner.y + Math.floor((inner.height - 1) / 2);
        buffer.drawText(inner.x, midY, content, inner.width, { fg: theme.muted, bg }, 'center');
      }
      break;
    }
  }
}

export function renderPreviewFrame(scene: TuiScene, activeModalId: string | null): PreviewFrame {
  const theme = PREVIEW_THEMES[scene.theme];
  const area: Rect = { x: 0, y: 0, width: scene.width, height: scene.height };
  const buffer = new CellBuffer(area.width, area.height, theme.fg, theme.bg);
  const layout = resolveLayoutTree(scene.root, area);

  for (const entry of layout.widgets) {
    drawWidgetPreview(buffer, entry.widget, entry.rect, entry.innerRect, scene, false);
  }

  let modalRect: Rect | null = null;
  let activeModal: ModalLayer | null = null;
  if (activeModalId) {
    const found = scene.modals.find((m) => m.id === activeModalId) ?? null;
    if (found) {
      activeModal = found;
      if (found.dimBackdrop) buffer.dimRect(area, 0.42);
      modalRect = resolveModalRect(found, area);
      const b = found.root.border === 'none' ? 0 : 1;
      const pad = found.root.padding ?? { top: 0, right: 0, bottom: 0, left: 0 };
      const inner: Rect = {
        x: modalRect.x + b + pad.left,
        y: modalRect.y + b + pad.top,
        width: Math.max(0, modalRect.width - 2 * b - pad.left - pad.right),
        height: Math.max(0, modalRect.height - 2 * b - pad.top - pad.bottom),
      };
      drawWidgetPreview(buffer, found.root, modalRect, inner, scene, true);
    }
  }

  return { buffer, layout, modalRect, activeModal };
}
