import { CellBuffer } from '../buffer/cellBuffer.js';
import type { ColorMode } from '../buffer/color.js';
import type { Alignment, ModalLayer, TuiScene, WidgetNode } from '../ir/schema.js';
import { getTheme, type ThemePalette } from '../ir/themes.js';
import {
  computeWidgetInnerRect,
  resolveLayoutTree,
  resolveModalRect,
  type Rect,
  type ResolvedLayout,
} from '../layout/solver.js';
import { getVariant } from './variants.js';

export type DataStressMode = 'normal' | 'empty' | 'overflow';

export interface RenderOptions {
  focusedId?: string | null;
  activeModalId?: string | null;
  colorMode?: ColorMode;
  stressMode?: DataStressMode;
  animationTick?: number;
  selectedIndexByWidget?: Record<string, number>;
}

export interface RenderedScene {
  buffer: CellBuffer;
  layout: ResolvedLayout;
  modalRect: Rect | null;
  activeModal: ModalLayer | null;
}

const SPARK_BLOCKS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'] as const;

function wrapTextLines(text: string, width: number): string[] {
  if (width <= 0) return [];
  const out: string[] = [];
  for (const rawLine of text.split('\n')) {
    if (rawLine.length === 0) {
      out.push('');
      continue;
    }
    const words = rawLine.split(' ');
    let current = '';
    for (const word of words) {
      if (current.length === 0) {
        if (word.length <= width) {
          current = word;
        } else {
          let rest = word;
          while (rest.length > width) {
            out.push(rest.slice(0, width));
            rest = rest.slice(width);
          }
          current = rest;
        }
      } else if (current.length + 1 + word.length <= width) {
        current = `${current} ${word}`;
      } else {
        out.push(current);
        current = word.length <= width ? word : word.slice(0, width);
      }
    }
    if (current.length > 0) out.push(current);
  }
  return out;
}

function readStringValue(
  widget: WidgetNode,
  scene: TuiScene,
  propKey: string,
  fallback: string,
  stress: DataStressMode,
): string {
  if (stress === 'empty') return '';
  if (widget.bind && scene.state[widget.bind]?.type === 'string') {
    const val = scene.state[widget.bind]!.mock as string;
    return stress === 'overflow' ? `${val} `.repeat(8).trim() : val;
  }
  const prop = widget.props[propKey];
  const base = typeof prop === 'string' ? prop : fallback;
  return stress === 'overflow' ? `${base} — extended overflow payload text `.repeat(4).trim() : base;
}

function readNumberValue(
  widget: WidgetNode,
  scene: TuiScene,
  propKey: string,
  fallback: number,
  stress: DataStressMode,
): number {
  if (stress === 'empty') return 0;
  if (stress === 'overflow') return 100;
  if (widget.bind && scene.state[widget.bind]?.type === 'number') {
    return scene.state[widget.bind]!.mock as number;
  }
  const prop = widget.props[propKey];
  return typeof prop === 'number' && Number.isFinite(prop) ? prop : fallback;
}

function readStringArray(
  widget: WidgetNode,
  scene: TuiScene,
  propKey: string,
  stress: DataStressMode,
): string[] {
  if (stress === 'empty') return [];
  let base: string[] = [];
  if (widget.bind && scene.state[widget.bind]?.type === 'string[]') {
    base = scene.state[widget.bind]!.mock as string[];
  } else {
    const raw = widget.props[propKey];
    if (Array.isArray(raw) && raw.every((x) => typeof x === 'string')) {
      base = raw;
    }
  }
  if (stress === 'overflow') {
    const sample = base.length > 0 ? base : ['item-alpha|running|99%|4.2G'];
    const expanded: string[] = [];
    for (let i = 0; i < 120; i++) {
      const src = sample[i % sample.length]!;
      expanded.push(`${String(i + 1).padStart(3, '0')} ${src} [long-overflow-entry]`);
    }
    return expanded;
  }
  return base;
}

function readNumberArray(
  widget: WidgetNode,
  scene: TuiScene,
  propKey: string,
  stress: DataStressMode,
): number[] {
  if (stress === 'empty') return [];
  let base: number[] = [];
  if (widget.bind && scene.state[widget.bind]?.type === 'number[]') {
    base = scene.state[widget.bind]!.mock as number[];
  } else {
    const raw = widget.props[propKey];
    if (Array.isArray(raw) && raw.every((x) => typeof x === 'number')) {
      base = raw;
    }
  }
  if (stress === 'overflow') {
    return Array.from({ length: 120 }, (_, i) => ((i * 37) % 100) + 1);
  }
  return base;
}

function drawBlock(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  theme: ThemePalette,
  fg: string,
  bg: string,
): void {
  const variant = getVariant(widget, 'clean');
  if (variant === 'tinted') {
    buffer.fillRect(inner, ' ', { fg, bg: theme.surface });
  } else if (variant === 'header' && inner.height >= 1) {
    buffer.fillRect({ x: inner.x, y: inner.y, width: inner.width, height: 1 }, ' ', {
      fg: theme.bg,
      bg: widget.fg ?? theme.accent,
      bold: true,
    });
    const label = widget.title || 'Section';
    buffer.drawText(inner.x + 1, inner.y, label, Math.max(0, inner.width - 2), {
      fg: theme.bg,
      bg: widget.fg ?? theme.accent,
      bold: true,
    });
  }
  const content = typeof widget.props['content'] === 'string' ? widget.props['content'] : '';
  if (content) {
    const startY = variant === 'header' ? inner.y + 1 : inner.y;
    const availH = inner.y + inner.height - startY;
    const lines = wrapTextLines(content, inner.width);
    for (let i = 0; i < lines.length && i < availH; i++) {
      buffer.drawText(inner.x, startY + i, lines[i]!, inner.width, {
        fg: theme.muted,
        bg: variant === 'tinted' ? theme.surface : bg,
      });
    }
  }
}

function drawText(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  scene: TuiScene,
  fg: string,
  bg: string,
  stress: DataStressMode,
): void {
  const content = readStringValue(widget, scene, 'content', '', stress);
  if (!content) return;
  const align: Alignment =
    widget.props['align'] === 'center' || widget.props['align'] === 'right'
      ? widget.props['align']
      : 'left';
  const bold = widget.bold === true || widget.props['bold'] === true;
  const italic = widget.props['italic'] === true;
  const underline = widget.props['underline'] === true;
  const wrap = widget.props['wrap'] !== false;
  const lines = wrap ? wrapTextLines(content, inner.width) : content.split('\n');
  for (let i = 0; i < lines.length && i < inner.height; i++) {
    buffer.drawText(inner.x, inner.y + i, lines[i]!, inner.width, { fg, bg, bold, italic, underline }, align);
  }
}

function drawList(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  scene: TuiScene,
  theme: ThemePalette,
  fg: string,
  bg: string,
  stress: DataStressMode,
  selectedOverride?: number,
): void {
  const items = readStringArray(widget, scene, 'items', stress);
  if (items.length === 0) {
    buffer.drawText(inner.x, inner.y, '(empty list)', inner.width, { fg: theme.muted, bg, italic: true });
    return;
  }
  const variant = getVariant(widget, 'arrow');
  const rawSel =
    selectedOverride ??
    (typeof widget.props['selectedIndex'] === 'number' ? widget.props['selectedIndex'] : 0);
  const sel = Math.max(0, Math.min(items.length - 1, rawSel));
  const scrollStart = sel >= inner.height ? sel - inner.height + 1 : 0;
  const accent = widget.fg ?? theme.accent;

  for (let row = 0; row < inner.height && scrollStart + row < items.length; row++) {
    const idx = scrollStart + row;
    const y = inner.y + row;
    const isSel = idx === sel;
    const label = items[idx]!;

    if (variant === 'bar') {
      if (isSel) {
        buffer.fillRect({ x: inner.x, y, width: inner.width, height: 1 }, ' ', {
          fg: theme.selectionFg,
          bg: theme.selectionBg,
        });
        buffer.set(inner.x, y, { char: '▎', fg: accent, bg: theme.selectionBg, bold: true });
      }
      buffer.drawText(inner.x + 2, y, label, Math.max(0, inner.width - 2), {
        fg: isSel ? theme.selectionFg : fg,
        bg: isSel ? theme.selectionBg : bg,
        bold: isSel,
      });
    } else if (variant === 'dot') {
      const marker = isSel ? '● ' : '○ ';
      buffer.drawText(inner.x, y, marker, inner.width, {
        fg: isSel ? accent : theme.muted,
        bg,
        bold: isSel,
      });
      buffer.drawText(inner.x + 2, y, label, Math.max(0, inner.width - 2), {
        fg: isSel ? theme.selectionFg : fg,
        bg,
        bold: isSel,
      });
    } else if (variant === 'inverse') {
      const rBg = isSel ? accent : bg;
      const rFg = isSel ? theme.bg : fg;
      if (isSel) {
        buffer.fillRect({ x: inner.x, y, width: inner.width, height: 1 }, ' ', { fg: rFg, bg: rBg });
      }
      buffer.drawText(inner.x + 1, y, label, Math.max(0, inner.width - 2), {
        fg: rFg,
        bg: rBg,
        bold: isSel,
      });
    } else {
      // arrow (default)
      const sym = typeof widget.props['highlightSymbol'] === 'string' ? widget.props['highlightSymbol'] : '▸ ';
      if (isSel) {
        buffer.fillRect({ x: inner.x, y, width: inner.width, height: 1 }, ' ', {
          fg: theme.selectionFg,
          bg: theme.selectionBg,
        });
      }
      const prefix = isSel ? sym : ' '.repeat(sym.length);
      buffer.drawText(inner.x, y, `${prefix}${label}`, inner.width, {
        fg: isSel ? theme.selectionFg : fg,
        bg: isSel ? theme.selectionBg : bg,
        bold: isSel,
      });
    }
  }
}

function drawTable(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  scene: TuiScene,
  theme: ThemePalette,
  fg: string,
  bg: string,
  stress: DataStressMode,
  selectedOverride?: number,
): void {
  const variant = getVariant(widget, 'minimal');
  const colsRaw = widget.props['columns'];
  const headers =
    Array.isArray(colsRaw) && colsRaw.every((x) => typeof x === 'string') && colsRaw.length > 0
      ? colsRaw
      : ['Name', 'Status', 'Value'];
  const rows = readStringArray(widget, scene, 'rows', stress);
  const accent = widget.fg ?? theme.accent;
  const colW = Math.max(4, Math.floor(inner.width / headers.length));

  // Header row
  headers.forEach((h, i) => {
    const w = i === headers.length - 1 ? inner.width - i * colW : colW - 1;
    buffer.drawText(inner.x + i * colW, inner.y, h, w, {
      fg: accent,
      bg,
      bold: true,
    });
  });

  let dataStartY = inner.y + 1;
  if (variant === 'lined' && inner.height > 2) {
    for (let x = 0; x < inner.width; x++) {
      buffer.set(inner.x + x, inner.y + 1, { char: '─', fg: theme.border, bg });
    }
    dataStartY = inner.y + 2;
  }

  if (rows.length === 0) {
    buffer.drawText(inner.x, dataStartY, '(no rows)', inner.width, { fg: theme.muted, bg, italic: true });
    return;
  }

  const avail = Math.max(0, inner.y + inner.height - dataStartY);
  const rawSel = selectedOverride ?? (typeof widget.props['selectedIndex'] === 'number' ? widget.props['selectedIndex'] : 0);
  const sel = Math.max(0, Math.min(rows.length - 1, rawSel));
  const scrollStart = sel >= avail && avail > 0 ? sel - avail + 1 : 0;

  for (let r = 0; r < avail && scrollStart + r < rows.length; r++) {
    const idx = scrollStart + r;
    const y = dataStartY + r;
    const isSel = idx === sel;
    const isAlt = variant === 'striped' && idx % 2 === 1;
    const rowBg = isSel ? theme.selectionBg : isAlt ? theme.surface : bg;
    const rowFg = isSel ? theme.selectionFg : fg;
    if (isSel || isAlt) {
      buffer.fillRect({ x: inner.x, y, width: inner.width, height: 1 }, ' ', { fg: rowFg, bg: rowBg });
    }
    const cells = rows[idx]!.split('|').map((s) => s.trim());
    headers.forEach((_, i) => {
      const w = i === headers.length - 1 ? inner.width - i * colW : colW - 1;
      buffer.drawText(inner.x + i * colW, y, cells[i] ?? '', w, {
        fg: rowFg,
        bg: rowBg,
        bold: isSel,
      });
    });
  }
}

function drawGauge(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  scene: TuiScene,
  theme: ThemePalette,
  bg: string,
  stress: DataStressMode,
): void {
  const variant = getVariant(widget, 'solid');
  const rawPct = readNumberValue(widget, scene, 'percent', 64, stress);
  const pct = Math.max(0, Math.min(100, rawPct));
  const fillCol = widget.fg ?? theme.accent;
  const label = typeof widget.props['label'] === 'string' ? widget.props['label'] : '';
  const showPct = widget.props['showPercentage'] !== false;
  const rowY = inner.y + Math.floor((inner.height - 1) / 2);

  const filledChar =
    variant === 'shade' ? '▓' : variant === 'line' ? '━' : variant === 'segmented' ? '▰' : '█';
  const emptyChar =
    variant === 'shade' ? '░' : variant === 'line' ? '─' : variant === 'segmented' ? '▱' : '░';

  const filled = Math.round((inner.width * pct) / 100);
  for (let x = 0; x < inner.width; x++) {
    const isFilled = x < filled;
    buffer.set(inner.x + x, rowY, {
      char: isFilled ? filledChar : emptyChar,
      fg: isFilled ? fillCol : theme.border,
      bg,
    });
  }

  const text = showPct ? `${label ? `${label}  ` : ''}${Math.round(pct)}%` : label;
  if (text && inner.width > 4) {
    const startX = inner.x + Math.max(0, Math.floor((inner.width - text.length) / 2));
    for (let i = 0; i < text.length; i++) {
      const px = startX + i;
      if (px >= inner.x + inner.width) break;
      const over = px - inner.x < filled;
      const solidBg = variant === 'solid' || variant === 'shade';
      buffer.set(px, rowY, {
        char: text[i]!,
        fg: over && solidBg ? theme.bg : theme.fg,
        bg: over && solidBg ? fillCol : bg,
        bold: true,
      });
    }
  }
}

function drawSparkline(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  scene: TuiScene,
  theme: ThemePalette,
  bg: string,
  stress: DataStressMode,
): void {
  const variant = getVariant(widget, 'blocks');
  const values = readNumberArray(widget, scene, 'data', stress);
  if (values.length === 0) {
    buffer.drawText(inner.x, inner.y, '(no samples)', inner.width, { fg: theme.muted, bg, italic: true });
    return;
  }
  const maxVal =
    typeof widget.props['maxValue'] === 'number' && widget.props['maxValue'] > 0
      ? widget.props['maxValue']
      : Math.max(1, ...values);
  const col = widget.fg ?? theme.accentAlt;
  const shown = values.slice(-inner.width);

  for (let i = 0; i < shown.length; i++) {
    const ratio = Math.max(0, Math.min(1, (shown[i] ?? 0) / maxVal));
    if (variant === 'braille') {
      const levelY = inner.y + inner.height - 1 - Math.round(ratio * (inner.height - 1));
      buffer.set(inner.x + i, levelY, { char: '⣿', fg: col, bg });
      continue;
    }
    const eighths = Math.round(ratio * inner.height * 8);
    for (let row = 0; row < inner.height; row++) {
      const y = inner.y + inner.height - 1 - row;
      const cellEighths = Math.max(0, Math.min(8, eighths - row * 8));
      if (cellEighths > 0) {
        const glyph = variant === 'thin' ? '┃' : SPARK_BLOCKS[cellEighths - 1]!;
        buffer.set(inner.x + i, y, { char: glyph, fg: col, bg });
      }
    }
  }
}

function drawTabs(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  scene: TuiScene,
  theme: ThemePalette,
  bg: string,
  stress: DataStressMode,
): void {
  const variant = getVariant(widget, 'pill');
  const rawTabs = widget.props['tabs'];
  const tabs =
    Array.isArray(rawTabs) && rawTabs.every((x) => typeof x === 'string') && rawTabs.length > 0
      ? rawTabs
      : ['Tab 1', 'Tab 2', 'Tab 3'];
  const activeIdx =
    widget.bind && scene.state[widget.bind]?.type === 'number'
      ? Math.max(0, Math.min(tabs.length - 1, scene.state[widget.bind]!.mock as number))
      : typeof widget.props['activeIndex'] === 'number'
        ? Math.max(0, Math.min(tabs.length - 1, widget.props['activeIndex']))
        : 0;
  const accent = widget.fg ?? theme.accent;
  let cx = inner.x;
  const limit = inner.x + inner.width;
  const list = stress === 'overflow' ? [...tabs, 'Extra', 'Archive', 'Settings', 'Diagnostics', 'Debug'] : tabs;

  list.forEach((tab, idx) => {
    if (cx >= limit) return;
    const isActive = idx === activeIdx;
    if (variant === 'underline') {
      const label = ` ${tab} `;
      buffer.drawText(cx, inner.y, label, limit - cx, {
        fg: isActive ? accent : theme.muted,
        bg,
        bold: isActive,
        underline: isActive,
      });
      cx += label.length + 1;
    } else if (variant === 'bracket') {
      const label = isActive ? `[${tab}]` : ` ${tab} `;
      buffer.drawText(cx, inner.y, label, limit - cx, {
        fg: isActive ? accent : theme.muted,
        bg,
        bold: isActive,
      });
      cx += label.length + 1;
    } else if (variant === 'slash') {
      const label = ` ${tab} `;
      buffer.drawText(cx, inner.y, label, limit - cx, {
        fg: isActive ? theme.fg : theme.muted,
        bg,
        bold: isActive,
      });
      cx += label.length;
      if (idx < list.length - 1 && cx < limit) {
        buffer.drawText(cx, inner.y, '/', limit - cx, { fg: theme.border, bg });
        cx += 1;
      }
    } else {
      // pill (default)
      const label = ` ${tab} `;
      buffer.drawText(cx, inner.y, label, limit - cx, {
        fg: isActive ? theme.bg : theme.muted,
        bg: isActive ? accent : bg,
        bold: isActive,
      });
      cx += label.length + 1;
    }
  });
}

function drawStatusBar(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  scene: TuiScene,
  theme: ThemePalette,
  stress: DataStressMode,
): void {
  const variant = getVariant(widget, 'powerline');
  const accent = widget.fg ?? theme.accent;
  const mode = readStringValue(widget, scene, 'mode', 'READY', stress) || 'READY';
  const rawHints = widget.props['hints'];
  const hints: Array<{ key: string; label: string }> = Array.isArray(rawHints)
    ? rawHints
        .filter(
          (h): h is { key: string; label: string } =>
            typeof h === 'object' && h !== null && 'key' in h && 'label' in h,
        )
        .map((h) => ({ key: String(h.key), label: String(h.label) }))
    : [
        { key: 'j/k', label: 'Move' },
        { key: '?', label: 'Help' },
        { key: 'q', label: 'Quit' },
      ];

  const barBg = variant === 'chips' ? theme.bg : theme.surface;
  buffer.fillRect(inner, ' ', { fg: theme.muted, bg: barBg });

  if (variant === 'vim') {
    const modeChunk = ` -- ${mode.toUpperCase()} -- `;
    buffer.drawText(inner.x, inner.y, modeChunk, inner.width, {
      fg: accent,
      bg: barBg,
      bold: true,
    });
    const rightText = hints.map((h) => `${h.key}:${h.label}`).join('  ');
    buffer.drawText(inner.x, inner.y, rightText, inner.width, { fg: theme.muted, bg: barBg }, 'right');
    return;
  }

  if (variant === 'split') {
    const left = ` ${mode} `;
    buffer.drawText(inner.x, inner.y, left, inner.width, { fg: theme.bg, bg: accent, bold: true });
    const rightHint = hints.map((h) => `[${h.key}] ${h.label}`).join('  ');
    buffer.drawText(
      inner.x + left.length + 1,
      inner.y,
      rightHint,
      Math.max(0, inner.width - left.length - 1),
      { fg: theme.fg, bg: barBg },
      'right',
    );
    return;
  }

  if (variant === 'chips') {
    let cx = inner.x;
    const modeChip = ` ${mode} `;
    buffer.drawText(cx, inner.y, modeChip, inner.width, { fg: theme.bg, bg: accent, bold: true });
    cx += modeChip.length + 2;
    for (const h of hints) {
      if (cx >= inner.x + inner.width) break;
      const k = ` ${h.key} `;
      buffer.drawText(cx, inner.y, k, inner.x + inner.width - cx, {
        fg: theme.fg,
        bg: theme.surface,
        bold: true,
      });
      cx += k.length;
      const l = ` ${h.label}  `;
      buffer.drawText(cx, inner.y, l, inner.x + inner.width - cx, {
        fg: theme.muted,
        bg: barBg,
      });
      cx += l.length;
    }
    return;
  }

  // powerline (default)
  const badge = ` ${mode} `;
  buffer.drawText(inner.x, inner.y, badge, inner.width, { fg: theme.bg, bg: accent, bold: true });
  let cx = inner.x + badge.length;
  if (cx < inner.x + inner.width) {
    buffer.set(cx, inner.y, { char: '', fg: accent, bg: barBg });
    cx += 2;
  }
  for (const h of hints) {
    if (cx >= inner.x + inner.width) break;
    const k = `${h.key} `;
    buffer.drawText(cx, inner.y, k, inner.x + inner.width - cx, {
      fg: accent,
      bg: barBg,
      bold: true,
    });
    cx += k.length;
    const l = `${h.label}  `;
    buffer.drawText(cx, inner.y, l, inner.x + inner.width - cx, { fg: theme.fg, bg: barBg });
    cx += l.length;
  }
}

function drawRasterArt(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  theme: ThemePalette,
  bg: string,
): void {
  const rawCells = widget.props['cells'];
  const gw = typeof widget.props['gridWidth'] === 'number' ? widget.props['gridWidth'] : 0;
  const gh = typeof widget.props['gridHeight'] === 'number' ? widget.props['gridHeight'] : 0;

  if (Array.isArray(rawCells) && gw > 0 && gh > 0 && rawCells.length >= gw * gh) {
    const offX = inner.x + Math.max(0, Math.floor((inner.width - gw) / 2));
    const offY = inner.y + Math.max(0, Math.floor((inner.height - gh) / 2));
    for (let y = 0; y < gh && offY + y < inner.y + inner.height; y++) {
      for (let x = 0; x < gw && offX + x < inner.x + inner.width; x++) {
        const entry = rawCells[y * gw + x] as { char?: string; fg?: string; bg?: string } | undefined;
        if (!entry || typeof entry.char !== 'string' || entry.char === ' ') continue;
        buffer.set(offX + x, offY + y, {
          char: entry.char,
          fg: typeof entry.fg === 'string' ? entry.fg : (widget.fg ?? theme.accent),
          bg: typeof entry.bg === 'string' ? entry.bg : bg,
        });
      }
    }
    return;
  }

  // Fallback label before baking happens in web studio
  const text = typeof widget.props['text'] === 'string' ? widget.props['text'] : 'tuicraft';
  const midY = inner.y + Math.floor((inner.height - 1) / 2);
  buffer.drawText(
    inner.x,
    midY,
    text,
    inner.width,
    { fg: widget.fg ?? theme.accent, bg, bold: true },
    'center',
  );
}

function drawAnimation(
  buffer: CellBuffer,
  widget: WidgetNode,
  inner: Rect,
  scene: TuiScene,
  theme: ThemePalette,
  fg: string,
  bg: string,
  tick: number,
): void {
  const clipId = typeof widget.props['clipId'] === 'string' ? widget.props['clipId'] : '';
  const clip = scene.animations.find((a) => a.id === clipId) ?? scene.animations[0];
  const rawFrames = clip?.frames ?? (Array.isArray(widget.props['frames']) ? (widget.props['frames'] as string[]) : ['⠋', '⠙', '⠹', '⠸']);
  if (rawFrames.length === 0) return;
  const frameStr = rawFrames[Math.abs(tick) % rawFrames.length]!;
  const lines = frameStr.split('\n');
  const startY = inner.y + Math.max(0, Math.floor((inner.height - lines.length) / 2));
  for (let i = 0; i < lines.length && startY + i < inner.y + inner.height; i++) {
    buffer.drawText(inner.x, startY + i, lines[i]!, inner.width, { fg: widget.fg ?? fg, bg, bold: true }, 'center');
  }
}

export function renderWidgetToBuffer(
  buffer: CellBuffer,
  widget: WidgetNode,
  rect: Rect,
  scene: TuiScene,
  theme: ThemePalette,
  options: { focused: boolean; stress: DataStressMode; tick: number; selectedOverride?: number },
): void {
  const bg = widget.bg ?? theme.bg;
  const fg = widget.fg ?? theme.fg;
  const borderCol = options.focused ? theme.borderFocused : (widget.borderColor ?? theme.border);

  buffer.fillRect(rect, ' ', { fg, bg });
  buffer.drawBox(
    rect,
    widget.border,
    { fg: borderCol, bg },
    widget.title,
    widget.titleAlign,
    { fg: options.focused ? theme.borderFocused : theme.accent, bg, bold: true },
  );

  const inner = computeWidgetInnerRect(widget, rect);
  if (inner.width <= 0 || inner.height <= 0) return;

  switch (widget.kind) {
    case 'block':
      drawBlock(buffer, widget, inner, theme, fg, bg);
      break;
    case 'text':
      drawText(buffer, widget, inner, scene, fg, bg, options.stress);
      break;
    case 'list':
      drawList(buffer, widget, inner, scene, theme, fg, bg, options.stress, options.selectedOverride);
      break;
    case 'table':
      drawTable(buffer, widget, inner, scene, theme, fg, bg, options.stress, options.selectedOverride);
      break;
    case 'gauge':
      drawGauge(buffer, widget, inner, scene, theme, bg, options.stress);
      break;
    case 'sparkline':
      drawSparkline(buffer, widget, inner, scene, theme, bg, options.stress);
      break;
    case 'tabs':
      drawTabs(buffer, widget, inner, scene, theme, bg, options.stress);
      break;
    case 'statusbar':
      drawStatusBar(buffer, widget, inner, scene, theme, options.stress);
      break;
    case 'raster_art':
      drawRasterArt(buffer, widget, inner, theme, bg);
      break;
    case 'animation':
      drawAnimation(buffer, widget, inner, scene, theme, fg, bg, options.tick);
      break;
  }
}

export function composeModalOverlay(
  buffer: CellBuffer,
  modal: ModalLayer,
  area: Rect,
  scene: TuiScene,
  theme: ThemePalette,
  stress: DataStressMode,
  tick: number,
): Rect {
  if (modal.dimBackdrop) {
    buffer.dimRect(area, 0.42);
  }
  const rect = resolveModalRect(modal, area);
  renderWidgetToBuffer(buffer, modal.root, rect, scene, theme, {
    focused: true,
    stress,
    tick,
  });
  return rect;
}

export function renderSceneToBuffer(scene: TuiScene, options: RenderOptions = {}): RenderedScene {
  const theme = getTheme(scene.theme);
  const stress = options.stressMode ?? 'normal';
  const tick = options.animationTick ?? 0;
  const area: Rect = { x: 0, y: 0, width: scene.width, height: scene.height };
  const buffer = new CellBuffer(area.width, area.height, theme.fg, theme.bg);
  const layout = resolveLayoutTree(scene.root, area);

  for (const entry of layout.widgets) {
    renderWidgetToBuffer(buffer, entry.widget, entry.rect, scene, theme, {
      focused: options.focusedId === entry.id,
      stress,
      tick,
      selectedOverride: options.selectedIndexByWidget?.[entry.id],
    });
  }

  let modalRect: Rect | null = null;
  let activeModal: ModalLayer | null = null;
  if (options.activeModalId) {
    const found = scene.modals.find((m) => m.id === options.activeModalId) ?? null;
    if (found) {
      activeModal = found;
      modalRect = composeModalOverlay(buffer, found, area, scene, theme, stress, tick);
    }
  }

  if (options.colorMode && options.colorMode !== 'truecolor') {
    buffer.applyDegradation(options.colorMode);
  }

  return { buffer, layout, modalRect, activeModal };
}
