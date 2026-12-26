import {
  serializeScene,
  type Alignment,
  type BorderStyle,
  type Constraint,
  type LayoutNode,
  type ModalAnchor,
} from '@tuicraft/core';
import React, { useRef } from 'react';
import { PRESET_OPTIONS } from '../store/defaultScene';
import { useSceneStore, type RailTab } from '../store/sceneStore';
import { THEME_LIST } from '../store/themes';
import { locateNode } from '../store/treeOps';

const BORDER_OPTIONS: BorderStyle[] = ['none', 'single', 'rounded', 'double', 'ascii'];
const CONSTRAINT_KINDS: Constraint['kind'][] = ['length', 'percentage', 'min', 'max', 'fill'];
const SWATCH_COLORS = ['#f5f4f0', '#f26430', '#fabd2f', '#5ce1c6', '#7aa2f7', '#cba6f7'] as const;
const SIZE_PRESETS = [
  { label: '60×20', w: 60, h: 20 },
  { label: '80×24', w: 80, h: 24 },
  { label: '92×28', w: 92, h: 28 },
  { label: '120×36', w: 120, h: 36 },
] as const;

function formatConstraint(c: Constraint): string {
  switch (c.kind) {
    case 'length':
      return `${c.value}c`;
    case 'percentage':
      return `${c.value}%`;
    case 'min':
      return `≥${c.value}`;
    case 'max':
      return `≤${c.value}`;
    case 'fill':
      return c.weight === 1 ? 'fill' : `fill(${c.weight})`;
  }
}

interface TreeRowProps {
  node: LayoutNode;
  depth: number;
  constraint?: Constraint;
}

const TreeRow: React.FC<TreeRowProps> = ({ node, depth, constraint }) => {
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const selectNode = useSceneStore((s) => s.selectNode);
  const toggleModalPreview = useSceneStore((s) => s.toggleModalPreview);

  const selected = selectedNodeId === node.id;
  const padLeft = 10 + depth * 12;

  if (node.type === 'split') {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            toggleModalPreview(null);
            selectNode(node.id);
          }}
          style={{ paddingLeft: padLeft }}
          className={`w-full pr-2.5 py-1.5 flex items-center justify-between text-[12px] rounded-lg transition-colors ${
            selected
              ? 'bg-signal/15 text-signal'
              : 'text-muted hover:text-ink hover:bg-white/[0.04]'
          }`}
        >
          <span className="font-medium truncate">
            {node.direction === 'horizontal' ? 'Columns' : 'Rows'}
          </span>
          {constraint && <span className="font-mono text-[10px] opacity-75">{formatConstraint(constraint)}</span>}
        </button>
        {node.children.map((child, idx) => (
          <TreeRow
            key={child.id}
            node={child}
            depth={depth + 1}
            constraint={node.constraints[idx]}
          />
        ))}
      </>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        toggleModalPreview(null);
        selectNode(node.id);
      }}
      style={{ paddingLeft: padLeft }}
      className={`w-full pr-2.5 py-1.5 flex items-center justify-between text-[12px] rounded-lg transition-colors ${
        selected
          ? 'bg-signal/15 text-ink'
          : 'text-ink/80 hover:text-ink hover:bg-white/[0.04]'
      }`}
    >
      <span className="truncate">{node.title || node.kind}</span>
      <span className="flex items-center gap-1.5 ml-2 shrink-0">
        <span className="font-mono text-[10px] text-muted">{node.kind}</span>
        {constraint && <span className="font-mono text-[10px] text-signal">{formatConstraint(constraint)}</span>}
      </span>
    </button>
  );
};

export const StudioRail: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scene = useSceneStore((s) => s.scene);
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const activeModalId = useSceneStore((s) => s.activeModalId);
  const railTab = useSceneStore((s) => s.railTab);
  const showGrid = useSceneStore((s) => s.showGrid);
  const showRulers = useSceneStore((s) => s.showRulers);
  const zoom = useSceneStore((s) => s.zoom);

  const setRailTab = useSceneStore((s) => s.setRailTab);
  const splitNode = useSceneStore((s) => s.splitNode);
  const deleteNode = useSceneStore((s) => s.deleteNode);
  const addModal = useSceneStore((s) => s.addModal);
  const toggleModalPreview = useSceneStore((s) => s.toggleModalPreview);
  const updateModal = useSceneStore((s) => s.updateModal);
  const updateWidget = useSceneStore((s) => s.updateWidget);
  const updateConstraint = useSceneStore((s) => s.updateConstraint);
  const flipSplitDirection = useSceneStore((s) => s.flipSplitDirection);
  const setTheme = useSceneStore((s) => s.setTheme);
  const setTerminalSize = useSceneStore((s) => s.setTerminalSize);
  const loadPreset = useSceneStore((s) => s.loadPreset);
  const toggleGrid = useSceneStore((s) => s.toggleGrid);
  const toggleRulers = useSceneStore((s) => s.toggleRulers);
  const setZoom = useSceneStore((s) => s.setZoom);
  const importSceneJson = useSceneStore((s) => s.importSceneJson);
  const showToast = useSceneStore((s) => s.showToast);

  const handleExport = (): void => {
    const json = serializeScene(scene);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = scene.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'layout';
    link.href = url;
    link.download = `${slug}.tui.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${slug}.tui.json`);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const res = importSceneJson(content);
      if (!res.ok) {
        showToast(res.diagnostics[0]?.message ?? 'Invalid .tui.json file', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const tabs: Array<{ id: RailTab; label: string }> = [
    { id: 'tools', label: 'Tools' },
    { id: 'style', label: 'Style' },
    { id: 'tree', label: 'Layers' },
  ];

  const renderTools = () => (
    <div className="p-3.5 space-y-5 overflow-y-auto flex-1">
      {/* Layout actions */}
      <div className="space-y-2">
        <p className="text-[11px] font-medium text-muted px-0.5">Structure</p>
        <button
          type="button"
          onClick={() => selectedNodeId && splitNode(selectedNodeId, 'horizontal')}
          disabled={!selectedNodeId}
          className="tactile-btn w-full h-9 px-3 justify-between text-[12.5px]"
        >
          <span>Split horizontal</span>
          <span className="keycap">H</span>
        </button>
        <button
          type="button"
          onClick={() => selectedNodeId && splitNode(selectedNodeId, 'vertical')}
          disabled={!selectedNodeId}
          className="tactile-btn w-full h-9 px-3 justify-between text-[12.5px]"
        >
          <span>Split vertical</span>
          <span className="keycap">V</span>
        </button>
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button type="button" onClick={addModal} className="tactile-btn h-8 px-2 text-[12px]">
            + Modal
          </button>
          <button
            type="button"
            onClick={() => selectedNodeId && deleteNode(selectedNodeId)}
            disabled={!selectedNodeId}
            className="tactile-btn h-8 px-2 text-[12px] text-[#f2a08c]"
          >
            Remove
          </button>
        </div>
      </div>

      {/* Canvas size & view switches */}
      <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
        <div className="flex items-center justify-between px-0.5">
          <p className="text-[11px] font-medium text-muted">Canvas</p>
          <span className="font-mono text-[10px] text-muted tabular-nums">
            {scene.width}×{scene.height}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1 bg-black/30 p-0.5 rounded-lg border border-white/[0.07]">
          {SIZE_PRESETS.map((p) => {
            const active = scene.width === p.w && scene.height === p.h;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => setTerminalSize(p.w, p.h)}
                className={`h-6 rounded-md font-mono text-[10px] tabular-nums transition-colors ${
                  active ? 'bg-control text-ink shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                {p.w}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-black/25 border border-white/[0.07] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2">
            <span className="text-[12px] text-ink/90">Grid</span>
            <button
              type="button"
              role="switch"
              aria-checked={showGrid}
              aria-label="Toggle character grid"
              data-on={showGrid}
              onClick={toggleGrid}
              className="pill-toggle"
            >
              <span className="pill-toggle-thumb" />
            </button>
          </div>
          <div className="bg-black/25 border border-white/[0.07] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2">
            <span className="text-[12px] text-ink/90">Rulers</span>
            <button
              type="button"
              role="switch"
              aria-checked={showRulers}
              aria-label="Toggle coordinate rulers"
              data-on={showRulers}
              onClick={toggleRulers}
              className="pill-toggle"
            >
              <span className="pill-toggle-thumb" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between bg-black/25 border border-white/[0.07] rounded-lg px-2.5 py-1.5">
          <span className="text-[12px] text-muted">Zoom</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom(zoom - 0.1)}
              aria-label="Zoom out"
              className="tactile-btn w-6 h-6 text-xs"
            >
              −
            </button>
            <span className="font-mono text-[11px] text-ink w-10 text-center tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom(zoom + 0.1)}
              aria-label="Zoom in"
              className="tactile-btn w-6 h-6 text-xs"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Theme swatches */}
      <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
        <div className="flex items-center justify-between px-0.5">
          <p className="text-[11px] font-medium text-muted">Theme</p>
          <span className="text-[11px] text-ink/90">
            {THEME_LIST.find((t) => t.id === scene.theme)?.name}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {THEME_LIST.map((theme) => {
            const active = scene.theme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                title={theme.name}
                aria-label={`Select ${theme.name} theme`}
                onClick={() => setTheme(theme.id)}
                style={{ backgroundColor: theme.bg }}
                className={`h-9 rounded-lg border flex items-center justify-center transition-all ${
                  active
                    ? 'border-signal ring-1 ring-signal/70'
                    : 'border-white/10 hover:border-white/25'
                }`}
              >
                <span
                  style={{ backgroundColor: theme.swatch }}
                  className="w-3.5 h-3.5 rounded-sm flex items-center justify-center text-[9px] font-bold text-[#111]"
                >
                  {active ? '✓' : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional prebuilt templates */}
      <div className="space-y-2 pt-4 border-t border-white/[0.07]">
        <p className="text-[11px] font-medium text-muted px-0.5">Start from template</p>
        <div className="space-y-1.5">
          {PRESET_OPTIONS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadPreset(preset.id)}
              className="w-full px-2.5 py-2 rounded-lg bg-black/25 hover:bg-white/[0.05] border border-white/[0.06] hover:border-white/[0.14] text-left transition-colors"
            >
              <div className="text-[12px] font-medium text-ink">{preset.name}</div>
              <div className="text-[10.5px] text-muted leading-snug mt-0.5">
                {preset.description}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderStyle = () => {
    if (!selectedNodeId) {
      return (
        <div className="p-5 flex-1 flex items-center justify-center text-center">
          <p className="text-[12px] text-muted leading-relaxed">
            Select any pane or overlay on the canvas to adjust its constraint, border, title, and color.
          </p>
        </div>
      );
    }

    const activeModal = activeModalId
      ? scene.modals.find((m) => m.id === activeModalId && (m.root.id === selectedNodeId || m.id === selectedNodeId))
      : undefined;

    if (activeModal) {
      const w = activeModal.root;
      return (
        <div className="p-3.5 space-y-4 overflow-y-auto flex-1">
          <div className="flex items-center justify-between">
            <h3 className="text-[12.5px] font-semibold text-ink truncate">{activeModal.name}</h3>
            <span className="font-mono text-[10px] text-signal">modal</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-muted block">Width %</span>
              <input
                type="number"
                min={10}
                max={100}
                value={activeModal.widthPercent}
                onChange={(e) => updateModal(activeModal.id, { widthPercent: Number(e.target.value) })}
                className="tactile-input w-full h-8 px-2.5 font-mono text-xs tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-muted block">Height %</span>
              <input
                type="number"
                min={10}
                max={100}
                value={activeModal.heightPercent}
                onChange={(e) => updateModal(activeModal.id, { heightPercent: Number(e.target.value) })}
                className="tactile-input w-full h-8 px-2.5 font-mono text-xs tabular-nums"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-[11px] text-muted block">Anchor</span>
            <select
              value={activeModal.anchor}
              onChange={(e) => updateModal(activeModal.id, { anchor: e.target.value as ModalAnchor })}
              className="tactile-input w-full h-8 px-2.5 text-xs"
            >
              <option value="center">Center</option>
              <option value="top">Top</option>
              <option value="bottom">Bottom</option>
            </select>
          </label>

          <div className="flex items-center justify-between bg-black/25 border border-white/[0.07] rounded-lg px-2.5 py-2">
            <span className="text-[12px] text-ink/90">Dim backdrop</span>
            <button
              type="button"
              role="switch"
              aria-checked={activeModal.dimBackdrop}
              data-on={activeModal.dimBackdrop}
              onClick={() => updateModal(activeModal.id, { dimBackdrop: !activeModal.dimBackdrop })}
              className="pill-toggle"
            >
              <span className="pill-toggle-thumb" />
            </button>
          </div>

          <div className="pt-3 border-t border-white/[0.07] space-y-2.5">
            <label className="space-y-1 block">
              <span className="text-[11px] text-muted block">Title</span>
              <input
                type="text"
                value={w.title}
                onChange={(e) => updateWidget(w.id, { title: e.target.value })}
                className="tactile-input w-full h-8 px-2.5 text-xs"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] text-muted block">Border</span>
              <select
                value={w.border}
                onChange={(e) => updateWidget(w.id, { border: e.target.value as BorderStyle })}
                className="tactile-input w-full h-8 px-2.5 text-xs"
              >
                {BORDER_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={() => deleteNode(activeModal.id)}
            className="tactile-btn w-full h-8 text-xs text-[#f2a08c]"
          >
            Remove modal
          </button>
        </div>
      );
    }

    const loc = locateNode(scene.root, selectedNodeId);
    if (!loc) {
      return (
        <div className="p-4 flex-1 text-xs text-muted">Selected node is no longer in the scene.</div>
      );
    }

    const parentConstraint = loc.parentSplit ? loc.parentSplit.constraints[loc.childIndex] : undefined;

    const renderConstraintBlock = () => {
      if (!loc.parentSplit || !parentConstraint) return null;
      const parentId = loc.parentSplit.id;
      const idx = loc.childIndex;
      const val = parentConstraint.kind === 'fill' ? parentConstraint.weight : parentConstraint.value;

      return (
        <div className="space-y-2 pb-3.5 border-b border-white/[0.07]">
          <p className="text-[11px] font-medium text-muted">Constraint</p>
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Constraint mode"
              value={parentConstraint.kind}
              onChange={(e) => {
                const kind = e.target.value as Constraint['kind'];
                if (kind === 'fill') updateConstraint(parentId, idx, { kind: 'fill', weight: 1 });
                else if (kind === 'percentage') updateConstraint(parentId, idx, { kind: 'percentage', value: 50 });
                else updateConstraint(parentId, idx, { kind, value: 12 });
              }}
              className="tactile-input h-8 px-2 text-xs"
            >
              {CONSTRAINT_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <input
              type="number"
              aria-label="Constraint value"
              min={parentConstraint.kind === 'fill' ? 1 : 0}
              max={parentConstraint.kind === 'percentage' ? 100 : 300}
              value={val}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (!Number.isFinite(n)) return;
                if (parentConstraint.kind === 'fill') {
                  updateConstraint(parentId, idx, { kind: 'fill', weight: Math.max(1, Math.round(n)) });
                } else if (parentConstraint.kind === 'percentage') {
                  updateConstraint(parentId, idx, { kind: 'percentage', value: Math.max(0, Math.min(100, Math.round(n))) });
                } else {
                  updateConstraint(parentId, idx, { kind: parentConstraint.kind, value: Math.max(0, Math.round(n)) });
                }
              }}
              className="tactile-input h-8 px-2.5 font-mono text-xs tabular-nums"
            />
          </div>
        </div>
      );
    };

    if (loc.node.type === 'split') {
      const split = loc.node;
      return (
        <div className="p-3.5 space-y-4 overflow-y-auto flex-1">
          <div className="flex items-center justify-between">
            <h3 className="text-[12.5px] font-semibold text-ink">
              {split.direction === 'horizontal' ? 'Columns' : 'Rows'}
            </h3>
            <span className="font-mono text-[10px] text-muted">{split.children.length} slots</span>
          </div>
          {renderConstraintBlock()}
          <button
            type="button"
            onClick={() => flipSplitDirection(split.id)}
            className="tactile-btn w-full h-8 text-xs"
          >
            Flip to {split.direction === 'horizontal' ? 'rows' : 'columns'}
          </button>
        </div>
      );
    }

    const w = loc.node;
    return (
      <div className="p-3.5 space-y-4 overflow-y-auto flex-1">
        <div className="flex items-center justify-between">
          <h3 className="text-[12.5px] font-semibold text-ink truncate">{w.title || w.id}</h3>
          <span className="font-mono text-[10px] text-signal">{w.kind}</span>
        </div>

        {renderConstraintBlock()}

        <div className="space-y-3">
          <label className="space-y-1 block">
            <span className="text-[11px] text-muted block">Title</span>
            <input
              type="text"
              value={w.title}
              onChange={(e) => updateWidget(w.id, { title: e.target.value })}
              placeholder="Untitled"
              className="tactile-input w-full h-8 px-2.5 text-xs"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-muted block">Border</span>
              <select
                value={w.border}
                onChange={(e) => updateWidget(w.id, { border: e.target.value as BorderStyle })}
                className="tactile-input w-full h-8 px-2 text-xs"
              >
                {BORDER_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-muted block">Align</span>
              <select
                value={w.titleAlign}
                onChange={(e) => updateWidget(w.id, { titleAlign: e.target.value as Alignment })}
                className="tactile-input w-full h-8 px-2 text-xs"
              >
                <option value="left">left</option>
                <option value="center">center</option>
                <option value="right">right</option>
              </select>
            </label>
          </div>

          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] text-muted block">Accent color</span>
            <div className="grid grid-cols-6 gap-1.5">
              {SWATCH_COLORS.map((hex) => {
                const active = w.fg?.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Set color ${hex}`}
                    onClick={() => updateWidget(w.id, { fg: hex })}
                    style={{ backgroundColor: hex }}
                    className={`h-7 rounded-md border text-[10px] font-bold text-[#111] flex items-center justify-center transition-all ${
                      active ? 'border-white ring-1 ring-signal' : 'border-white/15 hover:scale-105'
                    }`}
                  >
                    {active ? '✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between bg-black/25 border border-white/[0.07] rounded-lg px-2.5 py-2">
            <span className="text-[12px] text-ink/90">Tab focusable</span>
            <button
              type="button"
              role="switch"
              aria-checked={w.focusable}
              data-on={w.focusable}
              onClick={() => updateWidget(w.id, { focusable: !w.focusable })}
              className="pill-toggle"
            >
              <span className="pill-toggle-thumb" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderTree = () => (
    <div className="p-2.5 flex flex-col flex-1 overflow-hidden gap-3">
      <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
        <TreeRow node={scene.root} depth={0} />
      </div>

      <div className="border-t border-white/[0.07] pt-2.5 space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-medium text-muted">Overlays</span>
          <button
            type="button"
            onClick={addModal}
            className="text-[11px] font-medium text-signal hover:underline"
          >
            + Add modal
          </button>
        </div>
        {scene.modals.length === 0 ? (
          <p className="px-1 text-[11px] text-muted">No modal overlays yet.</p>
        ) : (
          <div className="space-y-1 max-h-36 overflow-y-auto">
            {scene.modals.map((modal) => {
              const open = activeModalId === modal.id;
              return (
                <button
                  key={modal.id}
                  type="button"
                  onClick={() => toggleModalPreview(modal.id)}
                  className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[12px] border transition-colors ${
                    open
                      ? 'bg-signal/15 text-signal border-signal/40'
                      : 'bg-black/25 text-ink border-white/[0.07] hover:border-white/20'
                  }`}
                >
                  <span className="truncate">{modal.name}</span>
                  <span className="font-mono text-[10px] opacity-80">{open ? 'shown' : 'hidden'}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <aside className="w-[264px] shrink-0 bg-panel border border-white/[0.08] rounded-2xl flex flex-col overflow-hidden">
      {/* Segmented tab switcher */}
      <div className="p-2.5 border-b border-white/[0.07]">
        <div className="grid grid-cols-3 gap-0.5 bg-black/35 border border-white/[0.06] rounded-lg p-0.5">
          {tabs.map((tab) => {
            const active = railTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRailTab(tab.id)}
                className={`h-7 rounded-md text-[12px] font-medium transition-all ${
                  active
                    ? 'bg-control text-ink shadow-[0_1px_2px_rgba(0,0,0,0.45)] border border-white/[0.09]'
                    : 'text-muted border border-transparent hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {railTab === 'tools' && renderTools()}
      {railTab === 'style' && renderStyle()}
      {railTab === 'tree' && renderTree()}

      {/* Clean docked file actions footer (no chunky top bar buttons!) */}
      <div className="p-2.5 border-t border-white/[0.07] grid grid-cols-2 gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.tui.json,application/json"
          className="hidden"
          onChange={handleImport}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="tactile-btn h-8 text-[12px]"
        >
          Import
        </button>
        <button
          type="button"
          onClick={handleExport}
          className="tactile-btn tactile-btn-signal h-8 text-[12px]"
        >
          Export
        </button>
      </div>
    </aside>
  );
};
