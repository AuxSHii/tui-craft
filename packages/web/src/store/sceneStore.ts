import type {
  Constraint,
  KeyBinding,
  ModalAnchor,
  SceneDiagnostic,
  SplitDirection,
  StateField,
  ThemeId,
  TuiScene,
  WidgetKind,
  WidgetNode,
} from '@tuicraft/core';
import { parseSceneJson } from '@tuicraft/core';
import { produce } from 'immer';
import { create } from 'zustand';
import { createDefaultScene, PRESET_OPTIONS, type PresetId } from './defaultScene';
import {
  createNewModal,
  deleteNodeInScene,
  findFirstWidgetId,
  findSplitInScene,
  findWidgetInScene,
  insertWidgetAtZone,
  locateNode,
  resizeDividerInScene,
  splitNodeInScene,
  type DropZone,
} from './treeOps';

export type ActiveTool = 'select' | WidgetKind;

const MAX_HISTORY = 60;

function pushPast(past: TuiScene[], snapshot: TuiScene): TuiScene[] {
  const next = [...past, snapshot];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

export interface WidgetPatch {
  title?: string;
  titleAlign?: WidgetNode['titleAlign'];
  border?: WidgetNode['border'];
  fg?: string;
  bg?: string;
  borderColor?: string;
  bold?: boolean;
  focusable?: boolean;
  bind?: string | undefined;
  kind?: WidgetNode['kind'];
  props?: Record<string, unknown>;
}

export interface SceneStore {
  scene: TuiScene;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  activeModalId: string | null;
  activeTool: ActiveTool;
  draggingKind: WidgetNode['kind'] | null;
  showGrid: boolean;
  showRulers: boolean;
  zoom: number;
  commandPaletteOpen: boolean;
  toast: { message: string; tone: 'info' | 'error' } | null;

  past: TuiScene[];
  future: TuiScene[];

  // UI state
  setActiveTool: (tool: ActiveTool) => void;
  setDraggingKind: (kind: WidgetNode['kind'] | null) => void;
  selectNode: (id: string | null) => void;
  setHoveredNode: (id: string | null) => void;
  toggleGrid: () => void;
  toggleRulers: () => void;
  setZoom: (zoom: number) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  showToast: (message: string, tone?: 'info' | 'error') => void;
  clearToast: () => void;

  // Scene mutations
  loadPreset: (presetId: PresetId) => void;
  setSceneName: (name: string) => void;
  setTerminalSize: (width: number, height: number) => void;
  setTheme: (theme: ThemeId) => void;
  splitNode: (id: string, direction: SplitDirection) => void;
  insertWidget: (targetId: string, kind: WidgetNode['kind'], zone: DropZone) => void;
  deleteNode: (id: string) => void;
  updateConstraint: (splitId: string, index: number, constraint: Constraint) => void;
  nudgeSelectedConstraint: (delta: number) => void;
  flipSplitDirection: (splitId: string) => void;
  updateWidget: (id: string, patch: WidgetPatch) => void;
  bakeRasterCells: (id: string, gridWidth: number, gridHeight: number, cells: Array<{ char: string; fg: string; bg?: string }>) => void;
  setStateField: (key: string, field: StateField) => void;
  removeStateField: (key: string) => void;
  addKeyBinding: (binding: KeyBinding) => void;
  removeKeyBinding: (index: number) => void;
  addModal: () => void;
  toggleModalPreview: (modalId: string | null) => void;
  updateModal: (
    modalId: string,
    patch: { name?: string; widthPercent?: number; heightPercent?: number; anchor?: ModalAnchor; dimBackdrop?: boolean },
  ) => void;
  importSceneJson: (json: string) => { ok: true } | { ok: false; diagnostics: SceneDiagnostic[] };

  // Live divider dragging (1 undo snapshot per drag)
  commitSnapshot: () => void;
  resizeDividerLive: (
    splitId: string,
    beforeIndex: number,
    newBeforeCells: number,
    pairTotalCells: number,
    parentUsable: number,
  ) => void;

  // History
  undo: () => void;
  redo: () => void;
}

const initialScene = createDefaultScene();

export const useSceneStore = create<SceneStore>((set, get) => ({
  scene: initialScene,
  selectedNodeId: initialScene.root.id,
  hoveredNodeId: null,
  activeModalId: null,
  activeTool: 'select',
  draggingKind: null,
  showGrid: false,
  showRulers: true,
  zoom: 1,
  commandPaletteOpen: false,
  toast: null,
  past: [],
  future: [],

  setActiveTool: (tool) => set({ activeTool: tool }),
  setDraggingKind: (kind) => set({ draggingKind: kind }),
  selectNode: (id) => set({ selectedNodeId: id }),
  setHoveredNode: (id) => set({ hoveredNodeId: id }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleRulers: () => set((s) => ({ showRulers: !s.showRulers })),
  setZoom: (zoom) => set({ zoom: Math.max(0.6, Math.min(2, Math.round(zoom * 10) / 10)) }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  showToast: (message, tone = 'info') => set({ toast: { message, tone } }),
  clearToast: () => set({ toast: null }),

  loadPreset: (presetId) => {
    const preset = PRESET_OPTIONS.find((p) => p.id === presetId);
    if (!preset) return;
    const prev = get().scene;
    const next = preset.create();
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
      selectedNodeId: findFirstWidgetId(next.root),
      activeModalId: null,
      toast: { message: `Loaded ${preset.name}`, tone: 'info' },
    }));
  },

  setSceneName: (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const prev = get().scene;
    if (prev.name === trimmed) return;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: produce(prev, (draft) => {
        draft.name = trimmed;
      }),
    }));
  },

  setTerminalSize: (width, height) => {
    const prev = get().scene;
    const w = Math.max(20, Math.min(240, Math.round(width)));
    const h = Math.max(10, Math.min(80, Math.round(height)));
    if (prev.width === w && prev.height === h) return;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: produce(prev, (draft) => {
        draft.width = w;
        draft.height = h;
      }),
    }));
  },

  setTheme: (theme) => {
    const prev = get().scene;
    if (prev.theme === theme) return;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: produce(prev, (draft) => {
        draft.theme = theme;
      }),
    }));
  },

  splitNode: (id, direction) => {
    const prev = get().scene;
    let newId: string | null = null;
    const next = produce(prev, (draft) => {
      newId = splitNodeInScene(draft, id, direction);
    });
    if (!newId) return;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
      selectedNodeId: newId,
    }));
  },

  insertWidget: (targetId, kind, zone) => {
    const prev = get().scene;
    let newId: string | null = null;
    const next = produce(prev, (draft) => {
      newId = insertWidgetAtZone(draft, targetId, kind, zone);
    });
    if (!newId) return;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
      selectedNodeId: newId,
      activeTool: 'select',
      draggingKind: null,
    }));
  },

  deleteNode: (id) => {
    const prev = get().scene;
    let nextId: string | null = null;
    const next = produce(prev, (draft) => {
      nextId = deleteNodeInScene(draft, id);
    });
    if (!nextId) return;
    const activeModalId = get().activeModalId;
    const stillExists = activeModalId ? next.modals.some((m) => m.id === activeModalId) : false;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
      selectedNodeId: nextId,
      activeModalId: stillExists ? activeModalId : null,
    }));
  },

  updateConstraint: (splitId, index, constraint) => {
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      const split = findSplitInScene(draft, splitId);
      if (!split || index < 0 || index >= split.constraints.length) return;
      split.constraints[index] = constraint;
    });
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
    }));
  },

  nudgeSelectedConstraint: (delta) => {
    const { scene, selectedNodeId } = get();
    if (!selectedNodeId) return;
    const loc = locateNode(scene.root, selectedNodeId);
    if (!loc || !loc.parentSplit) return;
    const current = loc.parentSplit.constraints[loc.childIndex];
    if (!current) return;

    let updated: Constraint;
    if (current.kind === 'length') {
      updated = { kind: 'length', value: Math.max(1, current.value + delta) };
    } else if (current.kind === 'percentage') {
      updated = { kind: 'percentage', value: Math.max(5, Math.min(95, current.value + delta)) };
    } else if (current.kind === 'min' || current.kind === 'max') {
      updated = { kind: current.kind, value: Math.max(1, current.value + delta) };
    } else {
      updated = { kind: 'fill', weight: Math.max(1, current.weight + (delta > 0 ? 1 : -1)) };
    }
    get().updateConstraint(loc.parentSplit.id, loc.childIndex, updated);
  },

  flipSplitDirection: (splitId) => {
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      const split = findSplitInScene(draft, splitId);
      if (!split) return;
      split.direction = split.direction === 'horizontal' ? 'vertical' : 'horizontal';
    });
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
    }));
  },

  updateWidget: (id, patch) => {
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      const widget = findWidgetInScene(draft, id);
      if (!widget) return;
      if (patch.title !== undefined) widget.title = patch.title;
      if (patch.titleAlign !== undefined) widget.titleAlign = patch.titleAlign;
      if (patch.border !== undefined) widget.border = patch.border;
      if (patch.fg !== undefined) widget.fg = patch.fg;
      if (patch.bg !== undefined) widget.bg = patch.bg;
      if (patch.borderColor !== undefined) widget.borderColor = patch.borderColor;
      if (patch.bold !== undefined) widget.bold = patch.bold;
      if (patch.focusable !== undefined) widget.focusable = patch.focusable;
      if ('bind' in patch) widget.bind = patch.bind;
      if (patch.kind !== undefined) widget.kind = patch.kind;
      if (patch.props !== undefined) widget.props = { ...widget.props, ...patch.props };
    });
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
    }));
  },

  bakeRasterCells: (id, gridWidth, gridHeight, cells) => {
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      const widget = findWidgetInScene(draft, id);
      if (!widget || widget.kind !== 'raster_art') return;
      widget.props['gridWidth'] = gridWidth;
      widget.props['gridHeight'] = gridHeight;
      widget.props['cells'] = cells;
    });
    set({ scene: next });
  },

  setStateField: (key, field) => {
    const clean = key.trim();
    if (!clean) return;
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      draft.state[clean] = field;
    });
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
    }));
  },

  removeStateField: (key) => {
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      delete draft.state[key];
    });
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
    }));
  },

  addKeyBinding: (binding) => {
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      draft.keybindings.push(binding);
    });
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
    }));
  },

  removeKeyBinding: (index) => {
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      draft.keybindings.splice(index, 1);
    });
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
    }));
  },

  addModal: () => {
    const prev = get().scene;
    let modalId = '';
    let widgetId = '';
    const next = produce(prev, (draft) => {
      const modal = createNewModal(draft);
      modalId = modal.id;
      widgetId = modal.root.id;
      draft.modals.push(modal);
    });
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
      activeModalId: modalId,
      selectedNodeId: widgetId,
    }));
  },

  toggleModalPreview: (modalId) => {
    const current = get().activeModalId;
    if (modalId === null || current === modalId) {
      set({ activeModalId: null });
      return;
    }
    const modal = get().scene.modals.find((m) => m.id === modalId);
    if (!modal) return;
    set({ activeModalId: modalId, selectedNodeId: modal.root.id });
  },

  updateModal: (modalId, patch) => {
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      const modal = draft.modals.find((m) => m.id === modalId);
      if (!modal) return;
      if (patch.name !== undefined) modal.name = patch.name;
      if (patch.widthPercent !== undefined) modal.widthPercent = Math.max(10, Math.min(100, patch.widthPercent));
      if (patch.heightPercent !== undefined) modal.heightPercent = Math.max(10, Math.min(100, patch.heightPercent));
      if (patch.anchor !== undefined) modal.anchor = patch.anchor;
      if (patch.dimBackdrop !== undefined) modal.dimBackdrop = patch.dimBackdrop;
    });
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
    }));
  },

  importSceneJson: (json) => {
    const parsed = parseSceneJson(json);
    if (!parsed.ok) {
      return { ok: false, diagnostics: parsed.diagnostics };
    }
    const prev = get().scene;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: parsed.scene,
      selectedNodeId: findFirstWidgetId(parsed.scene.root),
      activeModalId: null,
      toast: { message: `Imported "${parsed.scene.name}"`, tone: 'info' },
    }));
    return { ok: true };
  },

  commitSnapshot: () => {
    set((s) => ({
      past: pushPast(s.past, s.scene),
      future: [],
    }));
  },

  resizeDividerLive: (splitId, beforeIndex, newBeforeCells, pairTotalCells, parentUsable) => {
    const prev = get().scene;
    const next = produce(prev, (draft) => {
      resizeDividerInScene(draft, splitId, beforeIndex, newBeforeCells, pairTotalCells, parentUsable);
    });
    set({ scene: next });
  },

  undo: () => {
    const { past, future, scene } = get();
    if (past.length === 0) return;
    const previous = past[past.length - 1]!;
    set({
      scene: previous,
      past: past.slice(0, -1),
      future: [scene, ...future],
    });
  },

  redo: () => {
    const { past, future, scene } = get();
    if (future.length === 0) return;
    const next = future[0]!;
    set({
      scene: next,
      past: [...past, scene],
      future: future.slice(1),
    });
  },
}));
