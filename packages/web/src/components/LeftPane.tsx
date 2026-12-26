import {
  WIDGET_VARIANTS,
  type Alignment,
  type BorderStyle,
  type Constraint,
  type ModalAnchor,
  type StateFieldType,
  type WidgetKind,
} from '@tuicraft/core';
import React, { useRef, useState } from 'react';
import { CURATED_FONTS } from '../raster/rasterize';
import { useSceneStore, type ActiveTool } from '../store/sceneStore';
import { THEME_LIST } from '../store/themes';
import { locateNode } from '../store/treeOps';

const BORDER_OPTIONS: BorderStyle[] = ['none', 'single', 'rounded', 'double', 'ascii'];
const CONSTRAINT_KINDS: Constraint['kind'][] = ['length', 'percentage', 'min', 'max', 'fill'];
const PALETTE_SWATCHES = ['#f2dace', '#d49a9a', '#aa5e7a', '#7c0e44', '#7aa2f7', '#fabd2f'] as const;

const TOOL_LIST: Array<{ id: ActiveTool; label: string; glyph: string }> = [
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

const DEFAULT_BIND_TYPE: Partial<Record<WidgetKind, StateFieldType>> = {
  text: 'string',
  list: 'string[]',
  table: 'string[]',
  gauge: 'number',
  sparkline: 'number[]',
  tabs: 'number',
  statusbar: 'string',
};

export const LeftPane: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);
  const artFileRef = useRef<HTMLInputElement>(null);

  const [showKeys, setShowKeys] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newAction, setNewAction] = useState('');
  const [newBindName, setNewBindName] = useState('');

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
  const setStateField = useSceneStore((s) => s.setStateField);
  const addKeyBinding = useSceneStore((s) => s.addKeyBinding);
  const removeKeyBinding = useSceneStore((s) => s.removeKeyBinding);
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

  const handleArtImageUpload = (widgetId: string, e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateWidget(widgetId, { props: { source: 'image', imageDataUrl: reader.result } });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const renderRasterArtControls = (widgetId: string, props: Record<string, unknown>, fallbackFg: string) => {
    const source = props['source'] === 'image' ? 'image' : 'text';
    const renderMode = props['renderMode'] === 'half_block' ? 'half_block' : 'braille';
    const textVal = typeof props['text'] === 'string' ? props['text'] : 'tuicraft';
    const fontFamily = typeof props['fontFamily'] === 'string' ? props['fontFamily'] : 'Pacifico';
    const fgColor = typeof props['fgColor'] === 'string' ? props['fgColor'] : fallbackFg;
    const gradientEnd = typeof props['gradientEndColor'] === 'string' ? props['gradientEndColor'] : '';
    const threshold = typeof props['threshold'] === 'number' ? props['threshold'] : 110;

    return (
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            data-active={source === 'text'}
            onClick={() => updateWidget(widgetId, { props: { source: 'text' } })}
            className="seg-btn"
          >
            Text
          </button>
          <button
            type="button"
            data-active={source === 'image'}
            onClick={() => updateWidget(widgetId, { props: { source: 'image' } })}
            className="seg-btn"
          >
            Image
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            data-active={renderMode === 'braille'}
            onClick={() => updateWidget(widgetId, { props: { renderMode: 'braille' } })}
            className="seg-btn font-mono text-[11px]"
          >
            Braille ⣿
          </button>
          <button
            type="button"
            data-active={renderMode === 'half_block'}
            onClick={() => updateWidget(widgetId, { props: { renderMode: 'half_block' } })}
            className="seg-btn font-mono text-[11px]"
          >
            Half-Block ▀
          </button>
        </div>

        {source === 'text' ? (
          <>
            <input
              type="text"
              aria-label="Banner art text"
              value={textVal}
              onChange={(e) => updateWidget(widgetId, { props: { text: e.target.value } })}
              placeholder="Poster text…"
              className="studio-input w-full"
            />
            <label className="space-y-1 block">
              <span className="text-[10.5px] text-muted block">Font</span>
              <select
                value={fontFamily}
                onChange={(e) => updateWidget(widgetId, { props: { fontFamily: e.target.value } })}
                className="studio-input w-full"
                style={{ fontFamily: `"${fontFamily}", sans-serif` }}
              >
                {CURATED_FONTS.map((f) => (
                  <option
                    key={f.family}
                    value={f.family}
                    style={{ fontFamily: `"${f.family}", sans-serif` }}
                    className="bg-pane text-cream"
                  >
                    {f.label} ({f.category})
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[10.5px] text-muted block">Start color</span>
                <label className="studio-input flex items-center gap-1.5 px-2 cursor-pointer">
                  <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(fgColor) ? fgColor : '#f2dace'}
                    onChange={(e) => updateWidget(widgetId, { props: { fgColor: e.target.value } })}
                    className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                  />
                  <span className="font-mono text-[10px] truncate">{fgColor}</span>
                </label>
              </label>
              <label className="space-y-1">
                <span className="text-[10.5px] text-muted block">Gradient end</span>
                <div className="flex items-center gap-1">
                  <label className="studio-input flex-1 flex items-center gap-1.5 px-2 cursor-pointer min-w-0">
                    <input
                      type="color"
                      value={/^#[0-9a-f]{6}$/i.test(gradientEnd) ? gradientEnd : '#aa5e7a'}
                      onChange={(e) => updateWidget(widgetId, { props: { gradientEndColor: e.target.value } })}
                      className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer shrink-0"
                    />
                    <span className="font-mono text-[10px] truncate">{gradientEnd || 'none'}</span>
                  </label>
                  {gradientEnd && (
                    <button
                      type="button"
                      title="Clear gradient"
                      onClick={() => updateWidget(widgetId, { props: { gradientEndColor: '' } })}
                      className="text-muted hover:text-cream text-xs px-1"
                    >
                      ×
                    </button>
                  )}
                </div>
              </label>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <input
              ref={artFileRef}
              type="file"
              accept="image/png,image/svg+xml,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => handleArtImageUpload(widgetId, e)}
            />
            <button
              type="button"
              onClick={() => artFileRef.current?.click()}
              className="seg-btn w-full"
            >
              Upload PNG / SVG
            </button>
          </div>
        )}

        <label className="space-y-1 block">
          <div className="flex items-center justify-between text-[10.5px] text-muted">
            <span>Threshold</span>
            <span className="font-mono tabular-nums">{threshold}</span>
          </div>
          <input
            type="range"
            min={20}
            max={235}
            value={threshold}
            onChange={(e) => updateWidget(widgetId, { props: { threshold: Number(e.target.value) } })}
            className="w-full accent-[#aa5e7a]"
          />
        </label>
      </div>
    );
  };

  const renderStateBinding = (widgetId: string, kind: WidgetKind, currentBind: string | undefined) => {
    const expectedType = DEFAULT_BIND_TYPE[kind];
    if (!expectedType) return null;

    const boundField = currentBind ? scene.state[currentBind] : undefined;
    const compatibleKeys = Object.entries(scene.state)
      .filter(([, f]) => f.type === expectedType || (kind === 'tabs' && f.type === 'string[]'))
      .map(([k]) => k);

    const createAndBind = (): void => {
      const name = newBindName.trim().replace(/[^a-zA-Z0-9_]/g, '');
      if (!name) return;
      const defaultMock =
        expectedType === 'number'
          ? 50
          : expectedType === 'boolean'
            ? false
            : expectedType === 'string[]'
              ? ['First item', 'Second item', 'Third item']
              : expectedType === 'number[]'
                ? [20, 45, 70, 55, 85]
                : 'LIVE';
      setStateField(name, { type: expectedType, mock: defaultMock } as Parameters<typeof setStateField>[1]);
      updateWidget(widgetId, { bind: name });
      setNewBindName('');
    };

    return (
      <div className="pt-3 border-t border-hair space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-medium text-muted">Data binding</span>
          <span className="text-[10px] font-mono text-blush">
            {currentBind ? 'dynamic' : 'static'}
          </span>
        </div>

        <select
          aria-label="State field binding"
          value={currentBind ?? ''}
          onChange={(e) => updateWidget(widgetId, { bind: e.target.value || undefined })}
          className="studio-input w-full"
        >
          <option value="" className="bg-pane">Static (hardcoded)</option>
          {compatibleKeys.map((k) => (
            <option key={k} value={k} className="bg-pane font-mono">
              state.{k} ({scene.state[k]!.type})
            </option>
          ))}
        </select>

        {!currentBind && (
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newBindName}
              onChange={(e) => setNewBindName(e.target.value)}
              placeholder={`New ${expectedType} field…`}
              className="studio-input flex-1 min-w-0 font-mono text-[11px]"
            />
            <button type="button" onClick={createAndBind} className="seg-btn px-2.5">
              Bind
            </button>
          </div>
        )}

        {currentBind && boundField && (
          <label className="space-y-1 block">
            <span className="text-[10px] text-muted block">Mock preview value</span>
            {boundField.type === 'number' ? (
              <input
                type="number"
                value={boundField.mock}
                onChange={(e) => setStateField(currentBind, { ...boundField, mock: Number(e.target.value) })}
                className="studio-input w-full font-mono"
              />
            ) : boundField.type === 'string' ? (
              <input
                type="text"
                value={boundField.mock}
                onChange={(e) => setStateField(currentBind, { ...boundField, mock: e.target.value })}
                className="studio-input w-full"
              />
            ) : boundField.type === 'string[]' ? (
              <textarea
                rows={3}
                value={boundField.mock.join('\n')}
                onChange={(e) =>
                  setStateField(currentBind, {
                    ...boundField,
                    mock: e.target.value.split('\n').filter((l) => l.length > 0),
                  })
                }
                className="studio-input w-full h-auto py-1.5 font-mono text-[11px] leading-snug"
              />
            ) : boundField.type === 'number[]' ? (
              <input
                type="text"
                value={boundField.mock.join(', ')}
                onChange={(e) => {
                  const nums = e.target.value
                    .split(',')
                    .map((s) => Number(s.trim()))
                    .filter((n) => Number.isFinite(n));
                  setStateField(currentBind, { ...boundField, mock: nums });
                }}
                className="studio-input w-full font-mono text-[11px]"
              />
            ) : null}
          </label>
        )}
      </div>
    );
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
          <button type="button" onClick={() => flipSplitDirection(split.id)} className="seg-btn w-full">
            Flip to {split.direction === 'horizontal' ? 'rows' : 'columns'}
          </button>
        </div>
      );
    }

    const w = loc.node;
    const parentConstraint = loc.parentSplit ? loc.parentSplit.constraints[loc.childIndex] : undefined;
    const variants = WIDGET_VARIANTS[w.kind];
    const currentVariant = typeof w.props['variant'] === 'string' ? w.props['variant'] : variants?.[0]?.id;
    const contentVal = typeof w.props['content'] === 'string' ? w.props['content'] : '';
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

        {/* Style variants (e.g., Status Bar: Powerline / Chips / Split / Classic Vim) */}
        {variants && variants.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10.5px] text-muted block">Style</span>
            <div className="grid grid-cols-2 gap-1">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  data-active={currentVariant === v.id}
                  onClick={() => updateWidget(w.id, { props: { variant: v.id } })}
                  className="seg-btn text-[11px] truncate px-1.5"
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* RasterArt studio (fonts, gradients, half-block/braille, image upload) */}
        {w.kind === 'raster_art' && renderRasterArtControls(w.id, w.props, w.fg ?? '#f2dace')}

        {(w.kind === 'text' || w.kind === 'block') && (
          <div className="space-y-2">
            <input
              type="text"
              aria-label="Text content"
              value={contentVal}
              onChange={(e) => updateWidget(w.id, { props: { content: e.target.value } })}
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

        {w.kind !== 'raster_art' && (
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
        )}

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
                <option key={b} value={b} className="bg-pane">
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
                  <option key={k} value={k} className="bg-pane">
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

        <label className="flex items-center justify-between text-[11.5px] text-muted cursor-pointer">
          <span>Focusable with Tab</span>
          <input
            type="checkbox"
            checked={w.focusable}
            onChange={(e) => updateWidget(w.id, { focusable: e.target.checked })}
            className="accent-[#7c0e44] w-3.5 h-3.5 cursor-pointer"
          />
        </label>

        {renderStateBinding(w.id, w.kind, w.bind)}
      </div>
    );
  };

  return (
    <aside className="w-[260px] shrink-0 bg-pane border-r border-hair flex flex-col overflow-hidden select-none">
      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {/* Tool chips */}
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

        <div className="pt-4 border-t border-hair">{renderSelectionInspector()}</div>

        {/* Collapsible Keybindings manager */}
        <div className="pt-3 border-t border-hair space-y-2">
          <button
            type="button"
            onClick={() => setShowKeys((v) => !v)}
            className="w-full flex items-center justify-between text-[11px] font-medium text-muted hover:text-cream"
          >
            <span>Keybindings ({scene.keybindings.length})</span>
            <span>{showKeys ? '−' : '+'}</span>
          </button>
          {showKeys && (
            <div className="space-y-1.5">
              {scene.keybindings.map((kb, idx) => (
                <div
                  key={`${kb.key}-${kb.action}-${idx}`}
                  className="flex items-center justify-between gap-2 bg-control/60 rounded-md px-2 py-1 text-[11px]"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="keycap shrink-0">{kb.key}</span>
                    <span className="truncate text-cream/90">{kb.action}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeKeyBinding(idx)}
                    className="text-muted hover:text-cream"
                  >
                    ×
                  </button>
                </div>
              ))}
              <div className="flex gap-1">
                <input
                  type="text"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="Key"
                  className="studio-input w-12 font-mono text-[11px] px-1.5"
                />
                <input
                  type="text"
                  value={newAction}
                  onChange={(e) => setNewAction(e.target.value)}
                  placeholder="Action"
                  className="studio-input flex-1 min-w-0 text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newKey.trim() || !newAction.trim()) return;
                    addKeyBinding({
                      key: newKey.trim(),
                      action: newAction.trim(),
                      description: newAction.trim(),
                    });
                    setNewKey('');
                    setNewAction('');
                  }}
                  className="seg-btn px-2"
                >
                  +
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer: theme dots + Import */}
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
