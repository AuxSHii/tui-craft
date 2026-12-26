import type { Alignment, BorderStyle, Constraint, ModalAnchor } from '@tuicraft/core';
import React from 'react';
import { useSceneStore } from '../store/sceneStore';
import { THEME_LIST } from '../store/themes';
import { locateNode } from '../store/treeOps';

const BORDER_OPTIONS: BorderStyle[] = ['none', 'single', 'rounded', 'double', 'ascii'];
const CONSTRAINT_KINDS: Constraint['kind'][] = ['length', 'percentage', 'min', 'max', 'fill'];

export const InspectorPanel: React.FC = () => {
  const scene = useSceneStore((s) => s.scene);
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const activeModalId = useSceneStore((s) => s.activeModalId);

  const updateWidget = useSceneStore((s) => s.updateWidget);
  const updateConstraint = useSceneStore((s) => s.updateConstraint);
  const flipSplitDirection = useSceneStore((s) => s.flipSplitDirection);
  const splitNode = useSceneStore((s) => s.splitNode);
  const deleteNode = useSceneStore((s) => s.deleteNode);
  const updateModal = useSceneStore((s) => s.updateModal);
  const addModal = useSceneStore((s) => s.addModal);
  const setTheme = useSceneStore((s) => s.setTheme);

  const renderThemeSection = () => (
    <div className="px-4 py-3.5 border-t border-hair space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-ink">Theme</span>
        <span className="text-[11px] text-muted">
          {THEME_LIST.find((t) => t.id === scene.theme)?.name}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {THEME_LIST.map((t) => {
          const active = scene.theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              title={t.name}
              onClick={() => setTheme(t.id)}
              style={{ backgroundColor: t.bg }}
              className={`h-7 rounded-md border flex items-center justify-center transition-colors ${
                active ? 'border-select ring-1 ring-select' : 'border-[#333] hover:border-[#555]'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.swatch }} />
            </button>
          );
        })}
      </div>
    </div>
  );

  if (!selectedNodeId) {
    return (
      <aside className="w-[252px] shrink-0 bg-chrome border-l border-hair flex flex-col overflow-y-auto select-none">
        <div className="px-4 py-3.5 border-b border-hair">
          <h2 className="text-[12px] font-semibold text-ink">Canvas</h2>
        </div>
        <div className="px-4 py-4 space-y-2 text-[12px] text-muted leading-relaxed flex-1">
          <p>Select any element on the canvas to edit its text, layout, border, or color.</p>
          <p>Drag components from the left panel onto any edge to split.</p>
        </div>
        {renderThemeSection()}
      </aside>
    );
  }

  const activeModal = activeModalId
    ? scene.modals.find((m) => m.id === activeModalId && (m.root.id === selectedNodeId || m.id === selectedNodeId))
    : undefined;

  if (activeModal) {
    const w = activeModal.root;
    return (
      <aside className="w-[252px] shrink-0 bg-chrome border-l border-hair flex flex-col overflow-y-auto select-none">
        <div className="px-4 py-3.5 border-b border-hair flex items-center justify-between">
          <h2 className="text-[12px] font-semibold text-ink truncate">{activeModal.name}</h2>
          <span className="text-[10px] font-mono text-select">modal</span>
        </div>

        <div className="px-4 py-3.5 border-b border-hair space-y-3">
          <h3 className="text-[11px] font-medium text-ink">Overlay size</h3>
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
        </div>

        <div className="px-4 py-3.5 space-y-2.5 flex-1">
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
          <button
            type="button"
            onClick={() => deleteNode(activeModal.id)}
            className="w-full h-8 rounded-md bg-[#2a1c1c] hover:bg-[#362222] text-[#f59f9f] text-[12px] font-medium mt-2 transition-colors"
          >
            Delete modal
          </button>
        </div>
        {renderThemeSection()}
      </aside>
    );
  }

  const loc = locateNode(scene.root, selectedNodeId);
  if (!loc) {
    return (
      <aside className="w-[252px] shrink-0 bg-chrome border-l border-hair p-4 text-[12px] text-muted">
        Element not found.
      </aside>
    );
  }

  const parentConstraint = loc.parentSplit ? loc.parentSplit.constraints[loc.childIndex] : undefined;

  const renderConstraint = () => {
    if (!loc.parentSplit || !parentConstraint) return null;
    const parentId = loc.parentSplit.id;
    const idx = loc.childIndex;
    const val = parentConstraint.kind === 'fill' ? parentConstraint.weight : parentConstraint.value;

    return (
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[10.5px] text-muted block">Size mode</span>
          <select
            value={parentConstraint.kind}
            onChange={(e) => {
              const kind = e.target.value as Constraint['kind'];
              if (kind === 'fill') updateConstraint(parentId, idx, { kind: 'fill', weight: 1 });
              else if (kind === 'percentage') updateConstraint(parentId, idx, { kind: 'percentage', value: 50 });
              else updateConstraint(parentId, idx, { kind, value: 12 });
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
          <span className="text-[10.5px] text-muted block">
            {parentConstraint.kind === 'fill' ? 'Weight' : parentConstraint.kind === 'percentage' ? '%' : 'Cells'}
          </span>
          <input
            type="number"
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
            className="studio-input w-full font-mono tabular-nums"
          />
        </label>
      </div>
    );
  };

  if (loc.node.type === 'split') {
    const split = loc.node;
    return (
      <aside className="w-[252px] shrink-0 bg-chrome border-l border-hair flex flex-col overflow-y-auto select-none">
        <div className="px-4 py-3.5 border-b border-hair flex items-center justify-between">
          <h2 className="text-[12px] font-semibold text-ink">
            {split.direction === 'horizontal' ? 'Columns' : 'Rows'}
          </h2>
          <span className="text-[10.5px] font-mono text-muted">{split.children.length} slots</span>
        </div>
        <div className="px-4 py-3.5 space-y-3 flex-1">
          {renderConstraint()}
          <button
            type="button"
            onClick={() => flipSplitDirection(split.id)}
            className="seg-btn w-full"
          >
            Switch to {split.direction === 'horizontal' ? 'rows' : 'columns'}
          </button>
        </div>
        {renderThemeSection()}
      </aside>
    );
  }

  const w = loc.node;
  const currentContent =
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
  const fillHex = w.fg ?? '#f2f2f2';

  return (
    <aside className="w-[252px] shrink-0 bg-chrome border-l border-hair flex flex-col overflow-y-auto select-none">
      {/* Header matching Swiftsite/Framer clean Inspector */}
      <div className="px-4 py-3 border-b border-hair flex items-center justify-between">
        <h2 className="text-[12.5px] font-semibold text-ink capitalize">
          {w.kind.replace('_', ' ')}
        </h2>
        <button
          type="button"
          title="Delete element (Del)"
          onClick={() => deleteNode(w.id)}
          className="text-[11px] text-muted hover:text-[#f59f9f] transition-colors"
        >
          Remove
        </button>
      </div>

      {/* Typography / Text Content section */}
      {(w.kind === 'text' || w.kind === 'raster_art' || w.kind === 'block') && (
        <div className="px-4 py-3.5 border-b border-hair space-y-3">
          <h3 className="text-[11px] font-medium text-ink">Typography</h3>
          <label className="space-y-1 block">
            <span className="text-[10.5px] text-muted block">Content</span>
            <input
              type="text"
              value={currentContent}
              onChange={(e) => {
                if (w.kind === 'raster_art') {
                  updateWidget(w.id, { props: { text: e.target.value } });
                } else {
                  updateWidget(w.id, { props: { content: e.target.value } });
                }
              }}
              placeholder="Type text..."
              className="studio-input w-full"
            />
          </label>

          {w.kind === 'text' && (
            <>
              <div className="space-y-1">
                <span className="text-[10.5px] text-muted block">Format</span>
                <div className="grid grid-cols-3 gap-1">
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
                    data-active={isUnderline}
                    onClick={() => updateWidget(w.id, { props: { underline: !isUnderline } })}
                    className="seg-btn underline"
                  >
                    U
                  </button>
                  <button
                    type="button"
                    data-active={isItalic}
                    onClick={() => updateWidget(w.id, { props: { italic: !isItalic } })}
                    className="seg-btn italic"
                  >
                    I
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10.5px] text-muted block">Alignment</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['left', 'center', 'right'] as Alignment[]).map((al) => (
                    <button
                      key={al}
                      type="button"
                      data-active={textAlign === al}
                      onClick={() => updateWidget(w.id, { props: { align: al } })}
                      className="seg-btn capitalize text-[11px]"
                    >
                      {al}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Layout section */}
      <div className="px-4 py-3.5 border-b border-hair space-y-2.5">
        <h3 className="text-[11px] font-medium text-ink">Layout</h3>
        {renderConstraint()}
        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => splitNode(w.id, 'horizontal')}
            className="seg-btn text-[11px]"
          >
            Split H
          </button>
          <button
            type="button"
            onClick={() => splitNode(w.id, 'vertical')}
            className="seg-btn text-[11px]"
          >
            Split V
          </button>
        </div>
      </div>

      {/* Fill & Border section */}
      <div className="px-4 py-3.5 space-y-3 flex-1">
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-ink block">Fill</span>
          <label className="studio-input flex items-center gap-2 px-2 cursor-pointer">
            <input
              type="color"
              aria-label="Pick text or accent color"
              value={/^#[0-9a-f]{6}$/i.test(fillHex) ? fillHex : '#f2f2f2'}
              onChange={(e) => updateWidget(w.id, { fg: e.target.value })}
              className="w-4 h-4 rounded-sm border-0 bg-transparent cursor-pointer p-0"
            />
            <span className="font-mono text-[11px] uppercase text-ink flex-1">{fillHex}</span>
          </label>
        </div>

        <label className="space-y-1 block">
          <span className="text-[10.5px] text-muted block">Title</span>
          <input
            type="text"
            value={w.title}
            onChange={(e) => updateWidget(w.id, { title: e.target.value })}
            placeholder="None"
            className="studio-input w-full"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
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
          <label className="space-y-1">
            <span className="text-[10.5px] text-muted block">Title align</span>
            <select
              value={w.titleAlign}
              onChange={(e) => updateWidget(w.id, { titleAlign: e.target.value as Alignment })}
              className="studio-input w-full"
            >
              <option value="left">left</option>
              <option value="center">center</option>
              <option value="right">right</option>
            </select>
          </label>
        </div>

        <label className="flex items-center justify-between pt-1 cursor-pointer">
          <span className="text-[11.5px] text-muted">Focusable with Tab</span>
          <input
            type="checkbox"
            checked={w.focusable}
            onChange={(e) => updateWidget(w.id, { focusable: e.target.checked })}
            className="accent-[#3b82f6] w-3.5 h-3.5 cursor-pointer"
          />
        </label>
      </div>

      {/* Overlays quick-add row mirroring "Stroke  +" */}
      <div className="px-4 py-3 border-t border-hair flex items-center justify-between">
        <span className="text-[11px] font-medium text-ink">Modal overlay</span>
        <button
          type="button"
          onClick={addModal}
          aria-label="Add modal overlay"
          className="icon-btn w-6 h-6 text-ink"
        >
          +
        </button>
      </div>

      {renderThemeSection()}
    </aside>
  );
};
