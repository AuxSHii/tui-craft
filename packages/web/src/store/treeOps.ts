import type {
  Constraint,
  LayoutNode,
  ModalLayer,
  SplitDirection,
  SplitNode,
  TuiScene,
  WidgetKind,
  WidgetNode,
} from '@tuicraft/core';

let idCounter = 1;
export function nextNodeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36).slice(-4)}-${idCounter}`;
}

export type DropZone = 'left' | 'right' | 'top' | 'bottom' | 'center';

export interface NodeLocation {
  node: LayoutNode;
  parentSplit: SplitNode | null;
  childIndex: number;
}

export function locateNode(
  root: LayoutNode,
  targetId: string,
  parentSplit: SplitNode | null = null,
  childIndex = -1,
): NodeLocation | null {
  if (root.id === targetId) {
    return { node: root, parentSplit, childIndex };
  }
  if (root.type === 'split') {
    for (let i = 0; i < root.children.length; i++) {
      const child = root.children[i]!;
      const found = locateNode(child, targetId, root, i);
      if (found) return found;
    }
  }
  return null;
}

export function findFirstWidgetId(node: LayoutNode): string {
  if (node.type === 'widget') return node.id;
  return node.children[0] ? findFirstWidgetId(node.children[0]) : node.id;
}

export function findWidgetInScene(scene: TuiScene, id: string): WidgetNode | null {
  const loc = locateNode(scene.root, id);
  if (loc && loc.node.type === 'widget') return loc.node;
  for (const modal of scene.modals) {
    if (modal.root.id === id) return modal.root;
  }
  return null;
}

export function findSplitInScene(scene: TuiScene, id: string): SplitNode | null {
  const loc = locateNode(scene.root, id);
  return loc && loc.node.type === 'split' ? loc.node : null;
}

export function createWidgetPreset(kind: WidgetKind): WidgetNode {
  const id = nextNodeId(kind);
  switch (kind) {
    case 'text':
      return {
        id,
        type: 'widget',
        kind: 'text',
        title: 'Text',
        titleAlign: 'left',
        border: 'none',
        focusable: false,
        padding: { top: 1, right: 2, bottom: 1, left: 2 },
        props: { content: 'Headline Text', align: 'left' },
      };
    case 'raster_art':
      return {
        id,
        type: 'widget',
        kind: 'raster_art',
        title: 'Art',
        titleAlign: 'left',
        border: 'rounded',
        fg: '#f2dace',
        focusable: false,
        props: {
          source: 'text',
          renderMode: 'braille',
          text: 'tuicraft',
          fontFamily: 'Pacifico',
          fontWeight: 700,
          italic: false,
          fgColor: '#f2dace',
          gradientEndColor: '#aa5e7a',
          threshold: 110,
          gridWidth: 0,
          gridHeight: 0,
          cells: [],
        },
      };
    case 'list':
      return {
        id,
        type: 'widget',
        kind: 'list',
        title: 'List',
        titleAlign: 'left',
        border: 'rounded',
        focusable: true,
        props: {
          items: ['Overview', 'Analytics', 'Deployments', 'Settings'],
          selectedIndex: 0,
          highlightSymbol: '▸ ',
        },
      };
    case 'table':
      return {
        id,
        type: 'widget',
        kind: 'table',
        title: 'Table',
        titleAlign: 'left',
        border: 'rounded',
        focusable: true,
        props: {
          columns: ['Name', 'Status', 'CPU'],
          rows: ['api-1 | running | 14%', 'worker | idle | 2%'],
        },
      };
    case 'gauge':
      return {
        id,
        type: 'widget',
        kind: 'gauge',
        title: 'Progress',
        titleAlign: 'left',
        border: 'rounded',
        fg: '#3b82f6',
        focusable: false,
        props: { label: 'Build', percent: 68, showPercentage: true },
      };
    case 'sparkline':
      return {
        id,
        type: 'widget',
        kind: 'sparkline',
        title: 'Activity',
        titleAlign: 'left',
        border: 'rounded',
        fg: '#a78bfa',
        focusable: false,
        props: { data: [14, 28, 46, 38, 64, 82, 58, 71, 90, 62, 48, 76], maxValue: 100 },
      };
    case 'tabs':
      return {
        id,
        type: 'widget',
        kind: 'tabs',
        title: '',
        titleAlign: 'left',
        border: 'rounded',
        focusable: true,
        props: { tabs: ['Home', 'Logs', 'Config'] },
      };
    case 'statusbar':
      return {
        id,
        type: 'widget',
        kind: 'statusbar',
        title: '',
        titleAlign: 'left',
        border: 'none',
        focusable: false,
        props: {
          hints: [
            { key: 'j/k', label: 'Move' },
            { key: 'Enter', label: 'Open' },
            { key: 'q', label: 'Quit' },
          ],
        },
      };
    case 'animation':
      return {
        id,
        type: 'widget',
        kind: 'animation',
        title: 'Sprite',
        titleAlign: 'left',
        border: 'rounded',
        focusable: false,
        props: { frames: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧'], content: '⠋ Loading…' },
      };
    case 'block':
    default:
      return {
        id,
        type: 'widget',
        kind: 'block',
        title: 'Box',
        titleAlign: 'left',
        border: 'rounded',
        focusable: false,
        props: { content: '' },
      };
  }
}

export function insertWidgetAtZone(
  scene: TuiScene,
  targetId: string,
  kind: WidgetKind,
  zone: DropZone,
): string | null {
  const loc = locateNode(scene.root, targetId);
  if (!loc) return null;

  if (zone === 'center' && loc.node.type === 'widget') {
    const fresh = createWidgetPreset(kind);
    // Preserve id so selection stays locked cleanly
    fresh.id = loc.node.id;
    if (!loc.parentSplit) {
      scene.root = fresh;
    } else {
      loc.parentSplit.children[loc.childIndex] = fresh;
    }
    return fresh.id;
  }

  const direction: SplitDirection = zone === 'left' || zone === 'right' ? 'horizontal' : 'vertical';
  const insertBefore = zone === 'left' || zone === 'top';
  const fresh = createWidgetPreset(kind);

  const defaultConstraint: Constraint =
    kind === 'statusbar'
      ? { kind: 'length', value: 1 }
      : kind === 'tabs' || kind === 'gauge'
        ? { kind: 'length', value: 3 }
        : { kind: 'fill', weight: 1 };

  if (loc.parentSplit && loc.parentSplit.direction === direction) {
    const parent = loc.parentSplit;
    const insertIdx = insertBefore ? loc.childIndex : loc.childIndex + 1;
    parent.children.splice(insertIdx, 0, fresh);
    parent.constraints.splice(insertIdx, 0, defaultConstraint);
    return fresh.id;
  }

  const children = insertBefore ? [fresh, loc.node] : [loc.node, fresh];
  const constraints: Constraint[] = insertBefore
    ? [defaultConstraint, { kind: 'fill', weight: 1 }]
    : [{ kind: 'fill', weight: 1 }, defaultConstraint];

  const wrapper: SplitNode = {
    id: nextNodeId('split'),
    type: 'split',
    direction,
    constraints,
    children,
  };

  if (!loc.parentSplit) {
    scene.root = wrapper;
  } else {
    loc.parentSplit.children[loc.childIndex] = wrapper;
  }
  return fresh.id;
}

export function splitNodeInScene(
  scene: TuiScene,
  targetId: string,
  direction: SplitDirection,
): string | null {
  return insertWidgetAtZone(
    scene,
    targetId,
    'block',
    direction === 'horizontal' ? 'right' : 'bottom',
  );
}

export function deleteNodeInScene(scene: TuiScene, targetId: string): string | null {
  const modalIdx = scene.modals.findIndex((m) => m.id === targetId || m.root.id === targetId);
  if (modalIdx !== -1) {
    scene.modals.splice(modalIdx, 1);
    return findFirstWidgetId(scene.root);
  }

  const loc = locateNode(scene.root, targetId);
  if (!loc || !loc.parentSplit) return null;

  const parent = loc.parentSplit;
  parent.children.splice(loc.childIndex, 1);
  parent.constraints.splice(loc.childIndex, 1);

  if (parent.children.length === 1) {
    const survivor = parent.children[0]!;
    const parentLoc = locateNode(scene.root, parent.id);
    if (parentLoc) {
      if (!parentLoc.parentSplit) {
        scene.root = survivor;
      } else {
        parentLoc.parentSplit.children[parentLoc.childIndex] = survivor;
      }
      return findFirstWidgetId(survivor);
    }
  }

  const nextIdx = Math.min(loc.childIndex, parent.children.length - 1);
  const nextNode = parent.children[nextIdx];
  return nextNode ? findFirstWidgetId(nextNode) : findFirstWidgetId(scene.root);
}

export function resizeDividerInScene(
  scene: TuiScene,
  splitId: string,
  beforeIndex: number,
  newBeforeCells: number,
  pairTotalCells: number,
  parentUsable: number,
): void {
  const split = findSplitInScene(scene, splitId);
  if (!split) return;
  const beforeC = split.constraints[beforeIndex];
  const afterC = split.constraints[beforeIndex + 1];
  if (!beforeC || !afterC) return;

  const minCells = split.direction === 'horizontal' ? 6 : 1;
  const clampedBefore = Math.max(minCells, Math.min(pairTotalCells - minCells, newBeforeCells));
  const clampedAfter = Math.max(minCells, pairTotalCells - clampedBefore);
  const safeUsable = Math.max(1, parentUsable);

  if (beforeC.kind === 'length') {
    split.constraints[beforeIndex] = { kind: 'length', value: clampedBefore };
    if (afterC.kind === 'length') {
      split.constraints[beforeIndex + 1] = { kind: 'length', value: clampedAfter };
    }
    return;
  }

  const pctBefore = Math.max(5, Math.min(95, Math.round((clampedBefore / safeUsable) * 100)));
  split.constraints[beforeIndex] = { kind: 'percentage', value: pctBefore };

  if (afterC.kind === 'percentage') {
    const pairPct = Math.max(
      10,
      Math.min(100, Math.round(((clampedBefore + clampedAfter) / safeUsable) * 100)),
    );
    split.constraints[beforeIndex + 1] = { kind: 'percentage', value: Math.max(5, pairPct - pctBefore) };
  } else if (afterC.kind === 'length') {
    split.constraints[beforeIndex + 1] = { kind: 'length', value: clampedAfter };
  }
}

export function createNewModal(scene: TuiScene): ModalLayer {
  const idx = scene.modals.length + 1;
  const bindKey = `showModal${idx}`;
  scene.state[bindKey] = {
    type: 'boolean',
    mock: true,
    description: `Visibility flag for Modal ${idx}`,
  };
  return {
    id: nextNodeId('modal'),
    name: `Modal ${idx}`,
    widthPercent: 48,
    heightPercent: 42,
    anchor: 'center',
    dimBackdrop: true,
    visibleBind: bindKey,
    root: {
      id: nextNodeId('modal-pane'),
      type: 'widget',
      kind: 'text',
      title: `Dialog ${idx}`,
      titleAlign: 'center',
      border: 'rounded',
      focusable: false,
      padding: { top: 1, right: 2, bottom: 1, left: 2 },
      props: {
        content: 'Edit dialog content, size,\nand border on the right.',
        align: 'center',
      },
    },
  };
}
