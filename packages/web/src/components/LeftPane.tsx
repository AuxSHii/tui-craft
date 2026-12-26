import type { Alignment, BorderStyle, Constraint, ModalAnchor, WidgetKind } from '@tuicraft/core';
import React, { useRef } from 'react';
import { useSceneStore, type ActiveTool } from '../store/sceneStore';
import { THEME_LIST } from '../store/themes';
import { locateNode } from '../store/treeOps';

const BORDER_OPTIONS: BorderStyle[] = ['none', 'single', 'rounded', 'double', 'ascii'];
const CONSTRAINT_KINDS: Constraint['kind'][] = ['length', 'percentage', 'min', 'max', 'fill'];

const PALETTE_SWATCHES = [
  '#f2dace',
  '#d49a9a',
  '#aa5e7a',
  '#7c0e44',
  '#7aa2f7',
  '#fabd2f',
] as const;

interface ToolDef {
  id: ActiveTool;
  label: string;
  glyph: string;
}

const TOOL_LIST: ToolDef[] = [
  { id: 'select', label: 'Select', glyph: '↖' },
  { id: 'text', label: 'Text', glyph: 'T' },
  { id: 'block', label: 'Box', glyph: '□' },
  { id: 'raster_art', label: 'Art', glyph: '▀' },
  { id: 'list', label: 'List', glyph: '≡' },
  { id: 'table', label: 'Table', glyph: '⊞' },
  { id: 'gauge', label: 'Gauge', glyph: '▬' },
  { id: 'sparkline', label: 'Chart', glyph: '▆' },
  { id: 'tabs', label: 'Tabs', glyph: '⊟' },
  { id: 'statusbar', label: 'Status', glyph: '▁' },
];

export const LeftPane: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);

  const scene = useSceneStore((s) => s.scene);
  const activeTool = useSceneStore((s) => s.activeTool);
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const activeModalId = useSceneStore((s) => s.activeModalId);

  const setActiveTool = useSceneStore((s) => s.setActiveTool);
  const setDraggingKind = useSceneStore((s) => s.setDraggingKind);
  const updateWidget = useSceneStore((s) => s.updateWidget);
  const updateConstraint = useSceneStore((s) => s.updateConstraint);
  const flipSplitDirection = useSceneStore((s) => s.flipSplitDirection);
  const deleteNode = useSceneStore((s) => s.deleteNode);
  const addModal = useSceneStore((s) => s.addModal);
  const toggleModalPreview = useSceneStore((s) => s.toggleModalPreview);
  const updateModal = useSceneStore((s) => s.updateModal);
  const setTheme = useSceneStore((s) => s.setTheme);
  const importSceneJson = useSceneStore((s) => s.importSceneJson);
  const showToast = useSceneStore((s) => s.showToast);

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const res = importSceneJson(content);
      if (!res.ok) showToast(res.diagnostics[0]?.message ?? 'Invalid .tui.json', 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderSelectionInspector = () => {
    if (!selectedNodeId) {
      return (
        <p className="text-[11.5px] text-muted leading-relaxed">
          Click a tool above, then click anywhere on the canvas to place it.
        </p>
      );
    }

    const activeModal = activeModalId
      ? scene.modals.find((m) => m.id === activeModalId && (m.root.id === selectedNodeId || m.id === selectedNodeId))
      : undefined;

    if (activeModal) {
      const w = activeModal.root;
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-cream">{activeModal.name}</span>
            <button
              type="button"
              onClick={() => deleteNode(activeModal.id)}
              className="text-[11px] text-rose hover:text-cream"
            >
              Remove
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10.5px] text-muted block">Width %</span>
              <input
                type="number"
                min={10}
                max={100}
                value={activeModal.widthPercent}
                onChange={(e) => updateModal(activeModal.id, { widthPercent: Number(e.target.value) })}
                className="studio-input w-full font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] text-muted block">Height %</span>
              <input
                type="number"
                min={10}
                max={100}
                value={activeModal.heightPercent}
                onChange={(e) => updateModal(activeModal.id, { heightPercent: Number(e.target.value) })}
                className="studio-input w-full font-mono tabular-nums"
              />
            </label>
          </div>
          <label className="space-y-1 block">
            <span className="text-[10.5px] text-muted block">Anchor</span>
            <select
              value={activeModal.anchor}
              onChange={(e) => updateModal(activeModal.id, { anchor: e.target.value as ModalAnchor })}
              className="studio-input w-full"
            >
              <option value="center">Center</option>
              <option value="top">Top</option>
              <option value="bottom">Bottom</option>
            </select>
          </label>
          <label className="space-y-1 block">
            <span className="text-[10.5px] text-muted block">Title</span>
            <input
              type="text"
              value={w.title}
              onChange={(e) => updateWidget(w.id, { title: e.target.value })}
              className="studio-input w-full"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-[10.5px] text-muted block">Text</span>
            <input
              type="text"
              value={typeof w.props['content'] === 'string' ? w.props['content'] : ''}
              onChange={(e) => updateWidget(w.id, { props: { content: e.target.value } })}
              className="studio-input w-full"
            />
          </label>
        </div>
      );
    }

    const loc = locateNode(scene.root, selectedNodeId);
    if (!loc) return null;

    if (loc.node.type === 'split') {
      const split = loc.node;
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-cream">
              {split.direction === 'horizontal' ? 'Columns' : 'Rows'}
            </span>
            <span className="font-mono text-[10px] text-muted">{split.children.length} slots</span>
          </div>
          <button
            type="button"
            onClick={() => flipSplitDirection(split.id)}
            className="seg-btn w-full"
          >
            Flip to {split.direction === 'horizontal' ? 'rows' : 'columns'}
          </button>
        </div>
      );
    }

    const w = loc.node;
    const parentConstraint = loc.parentSplit ? loc.parentSplit.constraints[loc.childIndex] : undefined;
    const contentVal =
      typeof w.props['content'] === 'string'
        ? w.props['content']
        : typeof w.props['text'] === 'string'
          ? w.props['text']
          : '';
    const isBold = w.bold === true || w.props['bold'] === true;
    const isItalic = w.props['italic'] === true;
    const isUnderline = w.props['underline'] === true;
    const textAlign: Alignment =
      w.props['align'] === 'center' || w.props['align'] === 'right' ? w.props['align'] : 'left';

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold text-cream capitalize">
            {w.kind.replace('_', ' ')}
          </span>
          {loc.parentSplit && (
            <button
              type="button"
              onClick={() => deleteNode(w.id)}
              className="text-[11px] text-rose hover:text-cream transition-colors"
            >
              Remove
            </button>
          )}
        </div>

        {(w.kind === 'text' || w.kind === 'raster_art' || w.kind === 'block') && (
          <div className="space-y-2">
            <input
              type="text"
              aria-label="Text content"
              value={contentVal}
              onChange={(e) => {
                if (w.kind === 'raster_art') {
                  updateWidget(w.id, { props: { text: e.target.value } });
                } else {
                  updateWidget(w.id, { props: { content: e.target.value } });
                }
              }}
              placeholder="Write text…"
              className="studio-input w-full"
            />
            {w.kind === 'text' && (
              <div className="grid grid-cols-6 gap-1">
                <button
                  type="button"
                  data-active={isBold}
                  onClick={() => updateWidget(w.id, { bold: !isBold, props: { bold: !isBold } })}
                  className="seg-btn font-bold"
                >
                  B
                </button>
                <button
                  type="button"
                  data-active={isItalic}
                  onClick={() => updateWidget(w.id, { props: { italic: !isItalic } })}
                  className="seg-btn italic"
                >
                  I
                </button>
                <button
                  type="button"
                  data-active={isUnderline}
                  onClick={() => updateWidget(w.id, { props: { underline: !isUnderline } })}
                  className="seg-btn underline"
                >
                  U
                </button>
                {(['left', 'center', 'right'] as Alignment[]).map((al) => (
                  <button
                    key={al}
                    type="button"
                    data-active={textAlign === al}
                    onClick={() => updateWidget(w.id, { props: { align: al } })}
                    className="seg-btn text-[10px]"
                    title={`Align ${al}`}
                  >
                    {al === 'left' ? 'L' : al === 'center' ? 'C' : 'R'}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Color palette swatches */}
        <div className="space-y-1.5">
          <span className="text-[10.5px] text-muted block">Color</span>
          <div className="grid grid-cols-6 gap-1.5">
            {PALETTE_SWATCHES.map((hex) => {
              const active = w.fg?.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Color ${hex}`}
                  onClick={() => updateWidget(w.id, { fg: hex })}
                  style={{ backgroundColor: hex }}
                  className={`h-6 rounded-md border transition-transform hover:scale-105 ${
                    active ? 'border-white ring-1 ring-blush' : 'border-white/15'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[10.5px] text-muted block">Title</span>
            <input
              type="text"
              value={w.title}
              onChange={(e) => updateWidget(w.id, { title: e.target.value })}
              placeholder="None"
              className="studio-input w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10.5px] text-muted block">Border</span>
            <select
              value={w.border}
              onChange={(e) => updateWidget(w.id, { border: e.target.value as BorderStyle })}
              className="studio-input w-full"
            >
              {BORDER_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loc.parentSplit && parentConstraint && (
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10.5px] text-muted block">Size</span>
              <select
                value={parentConstraint.kind}
                onChange={(e) => {
                  const kind = e.target.value as Constraint['kind'];
                  if (kind === 'fill') updateConstraint(loc.parentSplit!.id, loc.childIndex, { kind: 'fill', weight: 1 });
                  else if (kind === 'percentage') updateConstraint(loc.parentSplit!.id, loc.childIndex, { kind: 'percentage', value: 50 });
                  else updateConstraint(loc.parentSplit!.id, loc.childIndex, { kind, value: 12 });
                }}
                className="studio-input w-full"
              >
                {CONSTRAINT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] text-muted block">Value</span>
              <input
                type="number"
                min={parentConstraint.kind === 'fill' ? 1 : 0}
                max={parentConstraint.kind === 'percentage' ? 100 : 300}
                value={parentConstraint.kind === 'fill' ? parentConstraint.weight : parentConstraint.value}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (!Number.isFinite(n)) return;
                  const pid = loc.parentSplit!.id;
                  const idx = loc.childIndex;
                  if (parentConstraint.kind === 'fill') {
                    updateConstraint(pid, idx, { kind: 'fill', weight: Math.max(1, Math.round(n)) });
                  } else if (parentConstraint.kind === 'percentage') {
                    updateConstraint(pid, idx, { kind: 'percentage', value: Math.max(0, Math.min(100, Math.round(n))) });
                  } else {
                    updateConstraint(pid, idx, { kind: parentConstraint.kind, value: Math.max(0, Math.round(n)) });
                  }
                }}
                className="studio-input w-full font-mono tabular-nums"
              />
            </label>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="w-[244px] shrink-0 bg-pane border-r border-hair flex flex-col overflow-hidden select-none">
      {/* Scrollable core: Tools + Contextual Inspector */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {/* Excalidraw-style Tool Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-medium text-muted">Tools</span>
            {activeTool !== 'select' && (
              <button
                type="button"
                onClick={() => setActiveTool('select')}
                className="text-[10.5px] text-blush hover:text-cream"
              >
                Esc
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {TOOL_LIST.map((tool) => {
              const active = activeTool === tool.id;
              const isWidget = tool.id !== 'select';
              return (
                <button
                  key={tool.id}
                  type="button"
                  data-active={active}
                  draggable={isWidget}
                  onDragStart={(e) => {
                    if (!isWidget) return;
                    e.dataTransfer.setData('application/tuicraft-widget', tool.id as WidgetKind);
                    e.dataTransfer.effectAllowed = 'copy';
                    setDraggingKind(tool.id as WidgetKind);
                  }}
                  onDragEnd={() => setDraggingKind(null)}
                  onClick={() => setActiveTool(tool.id)}
                  className="tool-chip"
                >
                  <span className="w-4 text-center font-mono text-[12px] opacity-85">{tool.glyph}</span>
                  <span className="truncate">{tool.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addModal}
            className="w-full h-8 rounded-lg border border-dashed border-[#4d3242] hover:border-rose bg-transparent hover:bg-control text-[11.5px] text-blush hover:text-cream transition-colors"
          >
            + Add modal
          </button>

          {scene.modals.length > 0 && (
            <div className="space-y-1 pt-0.5">
              {scene.modals.map((m) => {
                const open = activeModalId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModalPreview(m.id)}
                    className={`w-full h-7 px-2.5 rounded-md flex items-center justify-between text-[11.5px] border transition-colors ${
                      open
                        ? 'bg-wine/50 border-rose text-cream'
                        : 'bg-control/60 border-transparent text-muted hover:text-cream'
                    }`}
                  >
                    <span className="truncate">{m.name}</span>
                    <span className="text-[10px] opacity-75">{open ? 'open' : 'show'}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Contextual Properties — zero duplicate panels! */}
        <div className="pt-4 border-t border-hair">
          {renderSelectionInspector()}
        </div>
      </div>

      {/* Quiet bottom bar: Theme dots + Import */}
      <div className="p-3 border-t border-hair flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" aria-label="Canvas theme">
          {THEME_LIST.map((t) => {
            const active = scene.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                title={t.name}
                onClick={() => setTheme(t.id)}
                style={{ backgroundColor: t.swatch }}
                className={`w-4 h-4 rounded-full transition-transform hover:scale-110 ${
                  active ? 'ring-2 ring-cream ring-offset-2 ring-offset-pane' : 'opacity-70 hover:opacity-100'
                }`}
              />
            );
          })}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".json,.tui.json,application/json"
          className="hidden"
          onChange={handleImport}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="text-[11.5px] font-medium text-blush hover:text-cream transition-colors"
        >
          Import
        </button>
      </div>
    </aside>
  );
};
