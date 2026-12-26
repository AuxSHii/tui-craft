import type {
  Constraint,
  LayoutNode,
  ModalLayer,
  SplitDirection,
  SplitNode,
  TuiScene,
  WidgetNode,
} from '@tuicraft/core';

let idCounter = 1;
export function nextNodeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36).slice(-4)}-${idCounter}`;
}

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

export function createBlankWidget(title: string): WidgetNode {
  return {
    id: nextNodeId('pane'),
    type: 'widget',
    kind: 'block',
    title,
    titleAlign: 'left',
    border: 'rounded',
    focusable: false,
    props: {
      content: 'Select Style tab to tweak border, title & constraint',
    },
  };
}

export function splitNodeInScene(
  scene: TuiScene,
  targetId: string,
  direction: SplitDirection,
): string | null {
  const loc = locateNode(scene.root, targetId);
  if (!loc) return null;

  const fresh = createBlankWidget(direction === 'horizontal' ? 'New Column' : 'New Row');

  // If parent split already matches direction, insert a sibling cleanly
  if (loc.parentSplit && loc.parentSplit.direction === direction) {
    const parent = loc.parentSplit;
    const current = parent.constraints[loc.childIndex]!;
    let nextConstraint: Constraint = { kind: 'fill', weight: 1 };

    if (current.kind === 'percentage') {
      const firstHalf = Math.max(10, Math.floor(current.value / 2));
      parent.constraints[loc.childIndex] = { kind: 'percentage', value: firstHalf };
      nextConstraint = { kind: 'percentage', value: Math.max(10, current.value - firstHalf) };
    } else if (current.kind === 'length') {
      const firstHalf = Math.max(3, Math.floor(current.value / 2));
      parent.constraints[loc.childIndex] = { kind: 'length', value: firstHalf };
      nextConstraint = { kind: 'length', value: Math.max(3, current.value - firstHalf) };
    }

    parent.children.splice(loc.childIndex + 1, 0, fresh);
    parent.constraints.splice(loc.childIndex + 1, 0, nextConstraint);
    return fresh.id;
  }

  // Otherwise wrap target node inside a new SplitNode
  const wrapper: SplitNode = {
    id: nextNodeId('split'),
    type: 'split',
    direction,
    constraints: [
      { kind: 'fill', weight: 1 },
      { kind: 'fill', weight: 1 },
    ],
    children: [loc.node, fresh],
  };

  if (!loc.parentSplit) {
    scene.root = wrapper;
  } else {
    loc.parentSplit.children[loc.childIndex] = wrapper;
  }

  return fresh.id;
}

export function deleteNodeInScene(scene: TuiScene, targetId: string): string | null {
  const modalIdx = scene.modals.findIndex((m) => m.id === targetId || m.root.id === targetId);
  if (modalIdx !== -1) {
    scene.modals.splice(modalIdx, 1);
    return findFirstWidgetId(scene.root);
  }

  const loc = locateNode(scene.root, targetId);
  if (!loc || !loc.parentSplit) return null; // Never delete the sole root node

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
    widthPercent: 52,
    heightPercent: 44,
    anchor: 'center',
    dimBackdrop: true,
    visibleBind: bindKey,
    root: {
      id: nextNodeId('modal-pane'),
      type: 'widget',
      kind: 'text',
      title: `Overlay ${idx}`,
      titleAlign: 'center',
      border: 'double',
      focusable: false,
      padding: { top: 1, right: 2, bottom: 1, left: 2 },
      props: {
        content: 'Adjust overlay size, anchor,\nborder, and title in the Style tab.',
        align: 'center',
      },
    },
  };
}
