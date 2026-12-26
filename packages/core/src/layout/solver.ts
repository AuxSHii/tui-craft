import type { Constraint, LayoutNode, ModalLayer, SplitDirection, SplitNode, WidgetNode } from '../ir/schema.js';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ResolvedWidget {
  id: string;
  widget: WidgetNode;
  rect: Rect;
  innerRect: Rect;
}

export interface LayoutDivider {
  splitId: string;
  direction: SplitDirection;
  beforeIndex: number;
  position: number;
  spanStart: number;
  spanLength: number;
  parentUsable: number;
}

export interface ResolvedSplit {
  id: string;
  split: SplitNode;
  rect: Rect;
  childRects: Rect[];
}

export interface ResolvedLayout {
  widgets: ResolvedWidget[];
  widgetMap: Map<string, ResolvedWidget>;
  splits: ResolvedSplit[];
  dividers: LayoutDivider[];
}

export function insetRect(rect: Rect, insets: Insets): Rect {
  return {
    x: rect.x + insets.left,
    y: rect.y + insets.top,
    width: Math.max(0, rect.width - insets.left - insets.right),
    height: Math.max(0, rect.height - insets.top - insets.bottom),
  };
}

/**
 * Deterministic 4-pass 1D integer constraint solver matching ratatui layout math:
 * - Pass 1: Allocate fixed/guaranteed space (length, percentage, min).
 *           Clamp cleanly from the end if total allocated space exceeds `total`.
 * - Pass 2: Allocate max constraints up to their cap.
 * - Pass 3: Distribute remaining cells across weighted fill constraints,
 *           distributing 1-cell rounding remainders without dropping space.
 * - Pass 4: Expand min constraints into leftover space when no fill is present.
 */
export function solveConstraints(total: number, constraints: readonly Constraint[]): number[] {
  const count = constraints.length;
  if (count === 0) return [];

  const available = Math.max(0, Math.floor(total));
  const sizes = new Array<number>(count).fill(0);
  if (available === 0) return sizes;

  // Pass 1: length, percentage, min
  let used = 0;
  for (let i = 0; i < count; i++) {
    const c = constraints[i]!;
    let alloc = 0;
    if (c.kind === 'length') {
      alloc = Math.max(0, Math.floor(c.value));
    } else if (c.kind === 'percentage') {
      alloc = Math.round((available * Math.max(0, Math.min(100, c.value))) / 100);
    } else if (c.kind === 'min') {
      alloc = Math.max(0, Math.floor(c.value));
    }
    sizes[i] = alloc;
    used += alloc;
  }

  // Clamp cleanly from the end on overflow
  if (used > available) {
    let overflow = used - available;
    for (let i = count - 1; i >= 0 && overflow > 0; i--) {
      const current = sizes[i]!;
      const trim = Math.min(current, overflow);
      sizes[i] = current - trim;
      overflow -= trim;
    }
    return sizes;
  }

  let remaining = available - used;

  // Pass 2: max constraints up to their cap
  if (remaining > 0) {
    for (let i = 0; i < count && remaining > 0; i++) {
      const c = constraints[i]!;
      if (c.kind === 'max') {
        const cap = Math.max(0, Math.floor(c.value));
        const alloc = Math.min(cap, remaining);
        sizes[i] = alloc;
        remaining -= alloc;
      }
    }
  }

  // Pass 3: weighted fill constraints + deterministic 1-cell remainder distribution
  const fillIndices: number[] = [];
  let totalWeight = 0;
  for (let i = 0; i < count; i++) {
    const c = constraints[i]!;
    if (c.kind === 'fill') {
      fillIndices.push(i);
      totalWeight += Math.max(1, Math.floor(c.weight));
    }
  }

  if (fillIndices.length > 0 && remaining > 0) {
    const pool = remaining;
    let distributed = 0;
    const fractions: Array<{ index: number; frac: number }> = [];

    for (const idx of fillIndices) {
      const c = constraints[idx] as Extract<Constraint, { kind: 'fill' }>;
      const weight = Math.max(1, Math.floor(c.weight));
      const exact = (pool * weight) / totalWeight;
      const base = Math.floor(exact);
      sizes[idx] = base;
      distributed += base;
      fractions.push({ index: idx, frac: exact - base });
    }

    let leftover = pool - distributed;
    fractions.sort((a, b) => (b.frac !== a.frac ? b.frac - a.frac : a.index - b.index));
    let cursor = 0;
    while (leftover > 0) {
      const target = fractions[cursor % fractions.length]!;
      sizes[target.index] = sizes[target.index]! + 1;
      leftover -= 1;
      cursor += 1;
    }
    remaining = 0;
  }

  // Pass 4: expand min constraints when no fill is present
  if (fillIndices.length === 0 && remaining > 0) {
    const minIndices: number[] = [];
    for (let i = 0; i < count; i++) {
      if (constraints[i]!.kind === 'min') {
        minIndices.push(i);
      }
    }
    if (minIndices.length > 0) {
      const share = Math.floor(remaining / minIndices.length);
      let extra = remaining % minIndices.length;
      for (const idx of minIndices) {
        const bonus = extra > 0 ? 1 : 0;
        if (extra > 0) extra -= 1;
        sizes[idx] = sizes[idx]! + share + bonus;
      }
    }
  }

  return sizes;
}

/**
 * Split a rectangle horizontally (left-to-right) or vertically (top-to-bottom)
 * returning exact integer Rect[] matching solveConstraints.
 */
export function splitRect(
  area: Rect,
  direction: SplitDirection,
  constraints: readonly Constraint[],
  gap = 0,
): Rect[] {
  const count = constraints.length;
  if (count === 0) return [];

  const safeGap = Math.max(0, Math.floor(gap));
  const totalGap = safeGap * Math.max(0, count - 1);
  const axisTotal = direction === 'horizontal' ? area.width : area.height;
  const usable = Math.max(0, axisTotal - totalGap);
  const sizes = solveConstraints(usable, constraints);

  const rects: Rect[] = [];
  let cursor = direction === 'horizontal' ? area.x : area.y;

  for (let i = 0; i < count; i++) {
    const size = sizes[i]!;
    if (direction === 'horizontal') {
      rects.push({ x: cursor, y: area.y, width: size, height: area.height });
    } else {
      rects.push({ x: area.x, y: cursor, width: area.width, height: size });
    }
    cursor += size + safeGap;
  }

  return rects;
}

export function computeWidgetInnerRect(widget: WidgetNode, rect: Rect): Rect {
  const border = widget.border === 'none' ? 0 : 1;
  const pad = widget.padding ?? { top: 0, right: 0, bottom: 0, left: 0 };
  return insetRect(rect, {
    top: border + pad.top,
    right: border + pad.right,
    bottom: border + pad.bottom,
    left: border + pad.left,
  });
}

export function resolveLayoutTree(root: LayoutNode, area: Rect): ResolvedLayout {
  const widgets: ResolvedWidget[] = [];
  const widgetMap = new Map<string, ResolvedWidget>();
  const splits: ResolvedSplit[] = [];
  const dividers: LayoutDivider[] = [];

  const walk = (node: LayoutNode, rect: Rect): void => {
    if (node.type === 'widget') {
      const entry: ResolvedWidget = {
        id: node.id,
        widget: node,
        rect,
        innerRect: computeWidgetInnerRect(node, rect),
      };
      widgets.push(entry);
      widgetMap.set(node.id, entry);
      return;
    }

    const gap = Math.max(0, Math.floor(node.gap ?? 0));
    const childRects = splitRect(rect, node.direction, node.constraints, gap);
    splits.push({ id: node.id, split: node, rect, childRects });

    const totalGap = gap * Math.max(0, node.children.length - 1);
    const axisTotal = node.direction === 'horizontal' ? rect.width : rect.height;
    const parentUsable = Math.max(0, axisTotal - totalGap);

    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i]!;
      const childRect = childRects[i] ?? { x: rect.x, y: rect.y, width: 0, height: 0 };
      walk(child, childRect);

      if (i < node.children.length - 1) {
        dividers.push({
          splitId: node.id,
          direction: node.direction,
          beforeIndex: i,
          position:
            node.direction === 'horizontal'
              ? childRect.x + childRect.width
              : childRect.y + childRect.height,
          spanStart: node.direction === 'horizontal' ? rect.y : rect.x,
          spanLength: node.direction === 'horizontal' ? rect.height : rect.width,
          parentUsable,
        });
      }
    }
  };

  walk(root, area);
  return { widgets, widgetMap, splits, dividers };
}

export function resolveModalRect(modal: ModalLayer, area: Rect): Rect {
  const width = Math.min(
    area.width,
    Math.max(4, Math.round((area.width * modal.widthPercent) / 100)),
  );
  const height = Math.min(
    area.height,
    Math.max(3, Math.round((area.height * modal.heightPercent) / 100)),
  );
  const x = area.x + Math.max(0, Math.floor((area.width - width) / 2));

  let y: number;
  if (modal.anchor === 'top') {
    y = area.y + Math.min(1, Math.max(0, area.height - height));
  } else if (modal.anchor === 'bottom') {
    y = area.y + Math.max(0, area.height - height - 1);
  } else {
    y = area.y + Math.max(0, Math.floor((area.height - height) / 2));
  }

  return { x, y, width, height };
}
