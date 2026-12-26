import { describe, expect, it } from 'vitest';
import { SCENE_VERSION, type TuiScene } from '../ir/schema.js';
import { resolveLayoutTree, resolveModalRect, solveConstraints, splitRect } from './solver.js';

describe('layout/solver', () => {
  it('returns empty or zeros on degenerate inputs', () => {
    expect(solveConstraints(80, [])).toEqual([]);
    expect(solveConstraints(0, [{ kind: 'length', value: 10 }, { kind: 'fill', weight: 1 }])).toEqual([0, 0]);
    expect(splitRect({ x: 0, y: 0, width: 50, height: 10 }, 'horizontal', [])).toEqual([]);
  });

  it('Pass 1: allocates length/percentage/min and clamps from the end on overflow', () => {
    expect(
      solveConstraints(20, [
        { kind: 'length', value: 12 },
        { kind: 'length', value: 11 },
        { kind: 'min', value: 5 },
      ]),
    ).toEqual([12, 8, 0]);

    expect(
      solveConstraints(100, [
        { kind: 'length', value: 15 },
        { kind: 'percentage', value: 25 },
        { kind: 'fill', weight: 1 },
      ]),
    ).toEqual([15, 25, 60]);
  });

  it('Pass 2: caps max constraints strictly', () => {
    expect(
      solveConstraints(40, [
        { kind: 'length', value: 10 },
        { kind: 'max', value: 12 },
        { kind: 'fill', weight: 1 },
      ]),
    ).toEqual([10, 12, 18]);

    expect(
      solveConstraints(16, [
        { kind: 'length', value: 10 },
        { kind: 'max', value: 12 },
      ]),
    ).toEqual([10, 6]);
  });

  it('Pass 3: distributes weighted fill with exact remainder preservation', () => {
    const even = solveConstraints(10, [
      { kind: 'fill', weight: 1 },
      { kind: 'fill', weight: 1 },
      { kind: 'fill', weight: 1 },
    ]);
    expect(even).toEqual([4, 3, 3]);
    expect(even.reduce((sum, v) => sum + v, 0)).toBe(10);

    const weighted = solveConstraints(11, [
      { kind: 'fill', weight: 1 },
      { kind: 'fill', weight: 2 },
    ]);
    expect(weighted).toEqual([4, 7]);
    expect(weighted.reduce((sum, v) => sum + v, 0)).toBe(11);
  });

  it('Pass 4: expands min constraints into leftover space when no fill exists', () => {
    const expanded = solveConstraints(30, [
      { kind: 'min', value: 5 },
      { kind: 'min', value: 10 },
    ]);
    expect(expanded).toEqual([13, 17]);
    expect(expanded.reduce((sum, v) => sum + v, 0)).toBe(30);
  });

  it('splits rects horizontally and vertically with optional gaps', () => {
    const hRects = splitRect(
      { x: 2, y: 1, width: 22, height: 8 },
      'horizontal',
      [{ kind: 'fill', weight: 1 }, { kind: 'fill', weight: 1 }, { kind: 'fill', weight: 1 }],
      1,
    );
    expect(hRects).toEqual([
      { x: 2, y: 1, width: 7, height: 8 },
      { x: 10, y: 1, width: 7, height: 8 },
      { x: 18, y: 1, width: 6, height: 8 },
    ]);

    const vRects = splitRect(
      { x: 0, y: 0, width: 40, height: 10 },
      'vertical',
      [{ kind: 'length', value: 3 }, { kind: 'fill', weight: 1 }, { kind: 'length', value: 1 }],
    );
    expect(vRects).toEqual([
      { x: 0, y: 0, width: 40, height: 3 },
      { x: 0, y: 3, width: 40, height: 6 },
      { x: 0, y: 9, width: 40, height: 1 },
    ]);
  });

  it('resolves nested LayoutNode trees and computes dividers and inner rects', () => {
    const scene: TuiScene = {
      version: SCENE_VERSION,
      name: 'Test',
      width: 80,
      height: 24,
      theme: 'tokyo-night',
      state: {},
      keybindings: [],
      animations: [],
      modals: [],
      root: {
        id: 'root',
        type: 'split',
        direction: 'horizontal',
        constraints: [{ kind: 'length', value: 20 }, { kind: 'fill', weight: 1 }],
        children: [
          {
            id: 'sidebar',
            type: 'widget',
            kind: 'list',
            title: 'Menu',
            titleAlign: 'left',
            border: 'single',
            focusable: true,
            props: {},
          },
          {
            id: 'content',
            type: 'widget',
            kind: 'block',
            title: 'Canvas',
            titleAlign: 'left',
            border: 'none',
            focusable: false,
            props: {},
          },
        ],
      },
    };

    const resolved = resolveLayoutTree(scene.root, { x: 0, y: 0, width: 80, height: 24 });
    expect(resolved.widgets).toHaveLength(2);
    expect(resolved.widgetMap.get('sidebar')?.rect).toEqual({ x: 0, y: 0, width: 20, height: 24 });
    expect(resolved.widgetMap.get('sidebar')?.innerRect).toEqual({ x: 1, y: 1, width: 18, height: 22 });
    expect(resolved.widgetMap.get('content')?.rect).toEqual({ x: 20, y: 0, width: 60, height: 24 });
    expect(resolved.widgetMap.get('content')?.innerRect).toEqual({ x: 20, y: 0, width: 60, height: 24 });
    expect(resolved.dividers).toHaveLength(1);
    expect(resolved.dividers[0]?.position).toBe(20);
  });

  it('positions floating ModalLayer overlays by percentage and anchor', () => {
    const modal = {
      id: 'm1',
      name: 'Dialog',
      widthPercent: 50,
      heightPercent: 40,
      anchor: 'center' as const,
      dimBackdrop: true,
      visibleBind: 'open',
      root: {
        id: 'mw',
        type: 'widget' as const,
        kind: 'text' as const,
        title: 'Hi',
        titleAlign: 'left' as const,
        border: 'double' as const,
        focusable: false,
        props: {},
      },
    };
    const area = { x: 0, y: 0, width: 100, height: 30 };
    expect(resolveModalRect(modal, area)).toEqual({ x: 25, y: 9, width: 50, height: 12 });
    expect(resolveModalRect({ ...modal, anchor: 'top' }, area).y).toBe(1);
    expect(resolveModalRect({ ...modal, anchor: 'bottom' }, area).y).toBe(17);
  });
});
