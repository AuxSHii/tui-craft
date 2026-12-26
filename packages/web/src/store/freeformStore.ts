import {
  FreeformSceneSchema,
  createBlankFreeformScene,
  createLogViewerScene,
  createMinimalMonitorScene,
  createMinimalPlayerScene,
  createNotesAppScene,
  type AnimationClip,
  type FreeformElement,
  type FreeformKind,
  type FreeformScene,
} from '@tuicraft/core';
import { produce } from 'immer';
import { create } from 'zustand';

export type EditorTool = 'select' | FreeformKind;
export type FreeformTemplateId = 'blank' | 'minimal-player' | 'minimal-monitor' | 'notes-app' | 'log-viewer';

const MAX_HISTORY = 80;

let seq = 1;
function makeId(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36).slice(-4)}-${seq}`;
}

function pushPast(past: FreeformScene[], snap: FreeformScene): FreeformScene[] {
  const next = [...past, snap];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

export function createElementAt(kind: FreeformKind, x: number, y: number): FreeformElement {
  const id = makeId(kind);
  switch (kind) {
    case 'box':
      return {
        id,
        kind: 'box',
        x,
        y,
        width: 24,
        height: 8,
        fg: '#aa5e7a',
        border: 'rounded',
        align: 'left',
      };
    case 'line':
      return {
        id,
        kind: 'line',
        x,
        y,
        width: 24,
        height: 1,
        fg: '#e11d48',
        border: 'none',
        align: 'left',
        orientation: 'horizontal',
        lineStyle: 'thin',
      };
    case 'text':
      return {
        id,
        kind: 'text',
        x,
        y,
        width: 20,
        height: 1,
        fg: '#f2dace',
        border: 'none',
        align: 'left',
        text: 'Type here',
      };
    case 'banner':
      return {
        id,
        kind: 'banner',
        x,
        y,
        width: 28,
        height: 3,
        fg: '#e11d48',
        border: 'none',
        align: 'center',
        text: 'TITLE',
        bannerStyle: 'monoline',
        fontFamily: 'Pacifico',
        threshold: 110,
      };
    case 'slider':
      return {
        id,
        kind: 'slider',
        x,
        y,
        width: 34,
        height: 1,
        fg: '#e11d48',
        border: 'none',
        align: 'left',
        value: 35,
        sliderStyle: 'dot',
      };
    case 'list':
      return {
        id,
        kind: 'list',
        x,
        y,
        width: 26,
        height: 4,
        fg: '#f2dace',
        border: 'none',
        align: 'left',
        highlightSymbol: '▸ ',
        selectedIndex: 0,
        items: ['First item', 'Second item', 'Third item'],
      };
    case 'table':
      return {
        id,
        kind: 'table',
        x,
        y,
        width: 48,
        height: 7,
        fg: '#d49a9a',
        border: 'none',
        align: 'left',
        variant: 'lined',
        columns: ['Name', 'Status', 'CPU'],
        rows: ['api-1 | running | 14%', 'worker | idle | 2%', 'cache | running | 5%'],
        selectedIndex: 0,
      };
    case 'tabs':
      return {
        id,
        kind: 'tabs',
        x,
        y,
        width: 36,
        height: 1,
        fg: '#d49a9a',
        border: 'none',
        align: 'left',
        variant: 'underline',
        items: ['Home', 'Logs', 'Config'],
        activeIndex: 0,
      };
    case 'input':
      return {
        id,
        kind: 'input',
        x,
        y,
        width: 28,
        height: 3,
        fg: '#aa5e7a',
        border: 'rounded',
        align: 'left',
        placeholder: 'Search…',
      };
    case 'badge':
      return {
        id,
        kind: 'badge',
        x,
        y,
        width: 12,
        height: 1,
        fg: '#f2dace',
        bg: '#7c0e44',
        border: 'none',
        align: 'center',
        variant: 'solid',
        text: 'LIVE',
      };
    case 'statusbar':
      return {
        id,
        kind: 'statusbar',
        x: 1,
        y: Math.max(0, y),
        width: 86,
        height: 1,
        fg: '#aa5e7a',
        border: 'none',
        align: 'left',
        variant: 'powerline',
        text: 'NORMAL',
        items: ['j/k Move', '/ Search', '? Help', 'q Quit'],
      };
    case 'sparkline':
      return {
        id,
        kind: 'sparkline',
        x,
        y,
        width: 28,
        height: 4,
        fg: '#aa5e7a',
        border: 'none',
        align: 'left',
        data: [18, 32, 24, 56, 72, 48, 84, 62, 40, 68, 76, 52, 64, 88],
      };
    case 'image':
      return {
        id,
        kind: 'image',
        x,
        y,
        width: 22,
        height: 8,
        fg: '#d49a9a',
        border: 'none',
        align: 'center',
        threshold: 110,
      };
  }
}

export interface FreeformStore {
  scene: FreeformScene;
  tool: EditorTool;
  selectedId: string | null;
  editingTextId: string | null;
  showGrid: boolean;
  zoom: number;
  menuOpen: boolean;
  toast: string | null;

  past: FreeformScene[];
  future: FreeformScene[];

  setTool: (tool: EditorTool) => void;
  select: (id: string | null) => void;
  setEditingTextId: (id: string | null) => void;
  toggleGrid: () => void;
  setZoom: (zoom: number) => void;
  setMenuOpen: (open: boolean) => void;
  setToast: (msg: string | null) => void;

  loadTemplate: (id: FreeformTemplateId) => void;
  setSceneName: (name: string) => void;
  setCanvasSize: (width: number, height: number) => void;
  setCanvasBg: (bg: string) => void;
  setAnimations: (clips: AnimationClip[]) => void;
  importJson: (raw: string) => boolean;

  addElementAt: (kind: FreeformKind, x: number, y: number) => string;
  updateElement: (id: string, patch: Partial<FreeformElement>) => void;
  bakeCellsSilent: (id: string, gridWidth: number, gridHeight: number, cells: Array<{ char: string; fg: string; bg?: string }>) => void;

  commitSnapshot: () => void;
  moveElementLive: (id: string, x: number, y: number) => void;
  resizeElementLive: (id: string, x: number, y: number, width: number, height: number) => void;

  nudgeSelected: (dx: number, dy: number) => void;
  duplicateSelected: () => void;
  deleteSelected: () => void;
  moveLayer: (id: string, dir: 'front' | 'back' | 'forward' | 'backward') => void;

  undo: () => void;
  redo: () => void;
}

const initialScene = createMinimalPlayerScene();

export const useFreeformStore = create<FreeformStore>((set, get) => ({
  scene: initialScene,
  tool: 'select',
  selectedId: null,
  editingTextId: null,
  showGrid: false,
  zoom: 1,
  menuOpen: false,
  toast: null,
  past: [],
  future: [],

  setTool: (tool) => set({ tool, editingTextId: null }),
  select: (id) => set({ selectedId: id }),
  setEditingTextId: (id) => set({ editingTextId: id, selectedId: id }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  setZoom: (zoom) => set({ zoom: Math.max(0.6, Math.min(2, Math.round(zoom * 10) / 10)) }),
  setMenuOpen: (open) => set({ menuOpen: open }),
  setToast: (msg) => set({ toast: msg }),

  loadTemplate: (id) => {
    const prev = get().scene;
    const next =
      id === 'blank'
        ? createBlankFreeformScene()
        : id === 'minimal-monitor'
          ? createMinimalMonitorScene()
          : id === 'notes-app'
            ? createNotesAppScene()
            : id === 'log-viewer'
              ? createLogViewerScene()
              : createMinimalPlayerScene();
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: next,
      selectedId: null,
      editingTextId: null,
      tool: 'select',
      menuOpen: false,
      toast: `Loaded ${next.name}`,
    }));
  },

  setSceneName: (name) => {
    const prev = get().scene;
    set({
      scene: produce(prev, (draft) => {
        draft.name = name || 'Untitled';
      }),
    });
  },

  setCanvasSize: (width, height) => {
    const prev = get().scene;
    const w = Math.max(20, Math.min(240, Math.round(width)));
    const h = Math.max(10, Math.min(80, Math.round(height)));
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: produce(prev, (draft) => {
        draft.width = w;
        draft.height = h;
        const outer = draft.elements.find((e) => e.id === 'frame' || e.id === 'outer-frame' || e.id === 'mon-frame');
        if (outer && outer.x === 0 && outer.y === 0) {
          outer.width = w;
          outer.height = h;
        }
      }),
    }));
  },

  setCanvasBg: (bg) => {
    const prev = get().scene;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: produce(prev, (draft) => {
        draft.background = bg;
      }),
    }));
  },

  setAnimations: (clips) => {
    const prev = get().scene;
    set({
      scene: produce(prev, (draft) => {
        draft.animations = clips;
      }),
    });
  },

  importJson: (raw) => {
    try {
      const parsed = FreeformSceneSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        set({ toast: 'Invalid .tui.json scene file' });
        return false;
      }
      const prev = get().scene;
      set((s) => ({
        past: pushPast(s.past, prev),
        future: [],
        scene: parsed.data,
        selectedId: null,
        editingTextId: null,
        menuOpen: false,
        toast: `Imported ${parsed.data.name}`,
      }));
      return true;
    } catch {
      set({ toast: 'Could not parse JSON file' });
      return false;
    }
  },

  addElementAt: (kind, x, y) => {
    const prev = get().scene;
    const el = createElementAt(kind, x, y);
    el.x = Math.max(0, Math.min(prev.width - 1, Math.round(x)));
    el.y = Math.max(0, Math.min(prev.height - 1, Math.round(y)));
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: produce(prev, (draft) => {
        draft.elements.push(el);
      }),
      selectedId: el.id,
      editingTextId: kind === 'text' ? el.id : null,
      tool: 'select',
    }));
    return el.id;
  },

  updateElement: (id, patch) => {
    const prev = get().scene;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: produce(prev, (draft) => {
        const target = draft.elements.find((e) => e.id === id);
        if (target) Object.assign(target, patch);
      }),
    }));
  },

  bakeCellsSilent: (id, gridWidth, gridHeight, cells) => {
    const prev = get().scene;
    set({
      scene: produce(prev, (draft) => {
        const target = draft.elements.find((e) => e.id === id);
        if (!target) return;
        target.gridWidth = gridWidth;
        target.gridHeight = gridHeight;
        target.cells = cells;
      }),
    });
  },

  commitSnapshot: () => {
    set((s) => ({
      past: pushPast(s.past, s.scene),
      future: [],
    }));
  },

  moveElementLive: (id, x, y) => {
    const prev = get().scene;
    set({
      scene: produce(prev, (draft) => {
        const el = draft.elements.find((e) => e.id === id);
        if (!el) return;
        el.x = Math.max(0, Math.min(draft.width - 1, Math.round(x)));
        el.y = Math.max(0, Math.min(draft.height - 1, Math.round(y)));
      }),
    });
  },

  resizeElementLive: (id, x, y, width, height) => {
    const prev = get().scene;
    set({
      scene: produce(prev, (draft) => {
        const el = draft.elements.find((e) => e.id === id);
        if (!el) return;
        el.x = Math.max(0, Math.min(draft.width - 1, Math.round(x)));
        el.y = Math.max(0, Math.min(draft.height - 1, Math.round(y)));
        el.width = Math.max(1, Math.min(draft.width - el.x, Math.round(width)));
        el.height = Math.max(1, Math.min(draft.height - el.y, Math.round(height)));
      }),
    });
  },

  nudgeSelected: (dx, dy) => {
    const { selectedId, scene } = get();
    if (!selectedId) return;
    const el = scene.elements.find((e) => e.id === selectedId);
    if (!el) return;
    set((s) => ({
      past: pushPast(s.past, scene),
      future: [],
      scene: produce(scene, (draft) => {
        const target = draft.elements.find((e) => e.id === selectedId);
        if (!target) return;
        target.x = Math.max(0, Math.min(draft.width - 1, target.x + dx));
        target.y = Math.max(0, Math.min(draft.height - 1, target.y + dy));
      }),
    }));
  },

  duplicateSelected: () => {
    const { selectedId, scene } = get();
    if (!selectedId) return;
    const src = scene.elements.find((e) => e.id === selectedId);
    if (!src) return;
    const copy: FreeformElement = {
      ...JSON.parse(JSON.stringify(src)) as FreeformElement,
      id: makeId(src.kind),
      x: Math.min(scene.width - 2, src.x + 2),
      y: Math.min(scene.height - 1, src.y + 1),
    };
    set((s) => ({
      past: pushPast(s.past, scene),
      future: [],
      scene: produce(scene, (draft) => {
        draft.elements.push(copy);
      }),
      selectedId: copy.id,
    }));
  },

  deleteSelected: () => {
    const { selectedId, scene } = get();
    if (!selectedId) return;
    set((s) => ({
      past: pushPast(s.past, scene),
      future: [],
      scene: produce(scene, (draft) => {
        draft.elements = draft.elements.filter((e) => e.id !== selectedId);
      }),
      selectedId: null,
      editingTextId: null,
    }));
  },

  moveLayer: (id, dir) => {
    const prev = get().scene;
    set((s) => ({
      past: pushPast(s.past, prev),
      future: [],
      scene: produce(prev, (draft) => {
        const idx = draft.elements.findIndex((e) => e.id === id);
        if (idx === -1) return;
        const [item] = draft.elements.splice(idx, 1);
        if (!item) return;
        if (dir === 'front') draft.elements.push(item);
        else if (dir === 'back') draft.elements.unshift(item);
        else if (dir === 'forward') draft.elements.splice(Math.min(draft.elements.length, idx + 1), 0, item);
        else draft.elements.splice(Math.max(0, idx - 1), 0, item);
      }),
    }));
  },

  undo: () => {
    const { past, future, scene } = get();
    if (past.length === 0) return;
    const prev = past[past.length - 1]!;
    set({
      scene: prev,
      past: past.slice(0, -1),
      future: [scene, ...future],
      selectedId: null,
      editingTextId: null,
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
      selectedId: null,
      editingTextId: null,
    });
  },
}));
