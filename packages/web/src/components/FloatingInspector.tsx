import type { BannerStyle, BorderStyle, SliderStyle } from '@tuicraft/core';
import React, { useRef } from 'react';
import { CURATED_FONTS } from '../raster/rasterize';
import { useFreeformStore } from '../store/freeformStore';

const INK_SWATCHES = ['#f2dace', '#d49a9a', '#aa5e7a', '#e11d48', '#7c0e44', '#6b6568'] as const;
const BG_SWATCHES = ['transparent', '#000000', '#1d0d15', '#2a121f', '#141926'] as const;
const BORDERS: BorderStyle[] = ['none', 'single', 'rounded', 'double', 'ascii'];

export const FloatingInspector: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);

  const scene = useFreeformStore((s) => s.scene);
  const selectedId = useFreeformStore((s) => s.selectedId);
  const updateElement = useFreeformStore((s) => s.updateElement);
  const duplicateSelected = useFreeformStore((s) => s.duplicateSelected);
  const deleteSelected = useFreeformStore((s) => s.deleteSelected);
  const moveLayer = useFreeformStore((s) => s.moveLayer);
  const setCanvasBg = useFreeformStore((s) => s.setCanvasBg);

  const el = selectedId ? scene.elements.find((e) => e.id === selectedId) : undefined;

  if (!el) {
    return (
      <aside className="float-panel fixed top-16 left-3.5 z-20 w-[204px] p-3.5 space-y-3.5 select-none">
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-[#9e8588] block">Canvas</span>
          <div className="flex items-center gap-1.5">
            {['#000000', '#0b0608', '#140c11', '#1a1b26'].map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Canvas background ${hex}`}
                onClick={() => setCanvasBg(hex)}
                style={{ backgroundColor: hex }}
                className={`w-6 h-6 rounded-md border ${
                  scene.background === hex ? 'border-cream ring-1 ring-rose' : 'border-[#3a2a33]'
                }`}
              />
            ))}
          </div>
        </div>
        <p className="text-[11px] text-[#7f676b] leading-relaxed">
          Pick a tool above and click anywhere on the canvas. Double-click text to edit directly.
        </p>
      </aside>
    );
  }

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateElement(el.id, { imageDataUrl: reader.result, cells: [], gridWidth: 0, gridHeight: 0 });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <aside className="float-panel fixed top-16 left-3.5 z-20 w-[216px] max-h-[calc(100vh-132px)] overflow-y-auto p-3.5 space-y-3.5 select-none">
      {/* Color swatches */}
      <div className="space-y-1.5">
        <span className="text-[11px] text-[#9e8588] block">Color</span>
        <div className="flex items-center gap-1.5">
          {INK_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Color ${hex}`}
              onClick={() => updateElement(el.id, { fg: hex })}
              style={{ backgroundColor: hex }}
              className={`w-6 h-6 rounded-md border transition-transform hover:scale-105 ${
                el.fg?.toLowerCase() === hex ? 'border-white ring-1 ring-rose' : 'border-white/15'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Background fill */}
      <div className="space-y-1.5">
        <span className="text-[11px] text-[#9e8588] block">Fill</span>
        <div className="flex items-center gap-1.5">
          {BG_SWATCHES.map((hex) => {
            const active = (el.bg ?? 'transparent') === hex;
            return (
              <button
                key={hex}
                type="button"
                aria-label={`Background ${hex}`}
                onClick={() => updateElement(el.id, { bg: hex === 'transparent' ? undefined : hex })}
                style={
                  hex === 'transparent'
                    ? {
                        backgroundImage:
                          'linear-gradient(45deg, #2a2027 25%, transparent 25%, transparent 75%, #2a2027 75%), linear-gradient(45deg, #2a2027 25%, #161115 25%, #161115 75%, #2a2027 75%)',
                        backgroundSize: '8px 8px',
                        backgroundPosition: '0 0, 4px 4px',
                      }
                    : { backgroundColor: hex }
                }
                className={`w-6 h-6 rounded-md border ${
                  active ? 'border-cream ring-1 ring-rose' : 'border-[#3b2933]'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Element-specific controls */}
      {el.kind === 'banner' && (
        <div className="space-y-2.5 pt-2 border-t border-hair">
          <input
            type="text"
            value={el.text ?? ''}
            onChange={(e) => updateElement(el.id, { text: e.target.value, cells: [] })}
            placeholder="Wordmark"
            className="prop-input w-full"
          />
          <div className="grid grid-cols-3 gap-1">
            {([
              { id: 'monoline', label: 'Line' },
              { id: 'double', label: 'Double' },
              { id: 'block', label: 'Solid' },
              { id: 'minimal', label: 'Spaced' },
              { id: 'braille', label: 'Braille' },
              { id: 'half_block', label: 'Pixel' },
            ] as Array<{ id: BannerStyle; label: string }>).map((b) => (
              <button
                key={b.id}
                type="button"
                data-active={(el.bannerStyle ?? 'monoline') === b.id}
                onClick={() => {
                  const isRaster = b.id === 'braille' || b.id === 'half_block';
                  updateElement(el.id, {
                    bannerStyle: b.id,
                    cells: [],
                    height: isRaster ? Math.max(el.height, 6) : Math.max(3, el.height),
                    width: isRaster ? Math.max(el.width, 40) : el.width,
                  });
                }}
                className="prop-btn text-[10.5px]"
              >
                {b.label}
              </button>
            ))}
          </div>
          {(el.bannerStyle === 'braille' || el.bannerStyle === 'half_block') && (
            <>
              <select
                value={el.fontFamily ?? 'Syne'}
                onChange={(e) => updateElement(el.id, { fontFamily: e.target.value, cells: [] })}
                className="prop-input w-full"
              >
                {CURATED_FONTS.map((f) => (
                  <option key={f.family} value={f.family} className="bg-[#120f12]">
                    {f.label} ({f.category})
                  </option>
                ))}
              </select>
              <label className="space-y-1 block">
                <div className="flex justify-between text-[10.5px] text-[#9e8588]">
                  <span>Crispness</span>
                  <span className="font-mono">{el.threshold ?? 135}</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={220}
                  value={el.threshold ?? 135}
                  onChange={(e) => updateElement(el.id, { threshold: Number(e.target.value), cells: [] })}
                  className="w-full accent-[#aa5e7a]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[10.5px] text-[#9e8588] block">Gradient end</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={el.gradientEnd ?? '#aa5e7a'}
                    onChange={(e) => updateElement(el.id, { gradientEnd: e.target.value, cells: [] })}
                    className="w-7 h-6 bg-transparent border-0 p-0 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => updateElement(el.id, { gradientEnd: undefined, cells: [] })}
                    className="text-[11px] text-[#9e8588] hover:text-cream"
                  >
                    Solid
                  </button>
                </div>
              </label>
            </>
          )}
        </div>
      )}

      {el.kind === 'image' && (
        <div className="space-y-2 pt-2 border-t border-hair">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/svg+xml,image/jpeg,image/webp"
            className="hidden"
            onChange={handleImagePick}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="prop-btn w-full"
          >
            Upload PNG / SVG
          </button>
        </div>
      )}

      {el.kind === 'text' && (
        <div className="space-y-2 pt-2 border-t border-hair">
          <textarea
            rows={2}
            value={el.text ?? ''}
            onChange={(e) => updateElement(el.id, { text: e.target.value })}
            placeholder="Text"
            className="prop-input w-full h-auto py-1.5 leading-snug"
          />
          <div className="grid grid-cols-6 gap-1">
            <button
              type="button"
              data-active={el.bold === true}
              onClick={() => updateElement(el.id, { bold: !el.bold })}
              className="prop-btn font-bold"
            >
              B
            </button>
            <button
              type="button"
              data-active={el.italic === true}
              onClick={() => updateElement(el.id, { italic: !el.italic })}
              className="prop-btn italic"
            >
              I
            </button>
            <button
              type="button"
              data-active={el.underline === true}
              onClick={() => updateElement(el.id, { underline: !el.underline })}
              className="prop-btn underline"
            >
              U
            </button>
            {(['left', 'center', 'right'] as const).map((a) => (
              <button
                key={a}
                type="button"
                data-active={el.align === a}
                onClick={() => updateElement(el.id, { align: a })}
                className="prop-btn text-[10px]"
              >
                {a[0]!.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )}

      {el.kind === 'slider' && (
        <div className="space-y-2 pt-2 border-t border-hair">
          <div className="grid grid-cols-4 gap-1">
            {([
              { id: 'dot', label: 'Dot' },
              { id: 'thin', label: 'Line' },
              { id: 'solid', label: 'Bar' },
              { id: 'shade', label: 'Shade' },
            ] as Array<{ id: SliderStyle; label: string }>).map((s) => (
              <button
                key={s.id}
                type="button"
                data-active={(el.sliderStyle ?? 'dot') === s.id}
                onClick={() => updateElement(el.id, { sliderStyle: s.id })}
                className="prop-btn text-[10px]"
              >
                {s.label}
              </button>
            ))}
          </div>
          <label className="space-y-1 block">
            <div className="flex justify-between text-[10.5px] text-[#9e8588]">
              <span>Value</span>
              <span className="font-mono">{el.value ?? 35}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={el.value ?? 35}
              onChange={(e) => updateElement(el.id, { value: Number(e.target.value) })}
              className="w-full accent-[#aa5e7a]"
            />
          </label>
        </div>
      )}

      {el.kind === 'line' && (
        <div className="space-y-2 pt-2 border-t border-hair">
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              data-active={(el.orientation ?? 'horizontal') === 'horizontal'}
              onClick={() =>
                updateElement(el.id, {
                  orientation: 'horizontal',
                  width: Math.max(el.width, el.height),
                  height: 1,
                })
              }
              className="prop-btn"
            >
              Horiz
            </button>
            <button
              type="button"
              data-active={el.orientation === 'vertical'}
              onClick={() =>
                updateElement(el.id, {
                  orientation: 'vertical',
                  height: Math.max(el.width, el.height, 4),
                  width: 1,
                })
              }
              className="prop-btn"
            >
              Vert
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(['thin', 'double', 'dashed'] as const).map((ls) => (
              <button
                key={ls}
                type="button"
                data-active={(el.lineStyle ?? 'thin') === ls}
                onClick={() => updateElement(el.id, { lineStyle: ls })}
                className="prop-btn capitalize"
              >
                {ls}
              </button>
            ))}
          </div>
        </div>
      )}

      {el.kind === 'list' && (
        <div className="space-y-1.5 pt-2 border-t border-hair">
          <span className="text-[11px] text-[#9e8588] block">Items</span>
          <textarea
            rows={4}
            value={(el.items ?? []).join('\n')}
            onChange={(e) =>
              updateElement(el.id, {
                items: e.target.value.split('\n').filter((x) => x.length > 0),
              })
            }
            className="prop-input w-full h-auto py-1.5 font-mono text-[11px] leading-snug"
          />
        </div>
      )}

      {el.kind === 'badge' && (
        <div className="space-y-2 pt-2 border-t border-hair">
          <input
            type="text"
            value={el.text ?? ''}
            onChange={(e) => updateElement(el.id, { text: e.target.value })}
            placeholder="● LIVE"
            className="prop-input w-full"
          />
        </div>
      )}

      {el.kind === 'input' && (
        <div className="space-y-2 pt-2 border-t border-hair">
          <input
            type="text"
            value={el.placeholder ?? ''}
            onChange={(e) => updateElement(el.id, { placeholder: e.target.value })}
            placeholder="Placeholder…"
            className="prop-input w-full"
          />
        </div>
      )}

      {el.kind === 'tabs' && (
        <div className="space-y-2 pt-2 border-t border-hair">
          <input
            type="text"
            value={(el.items ?? []).join(', ')}
            onChange={(e) =>
              updateElement(el.id, {
                items: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="Home, Logs, Config"
            className="prop-input w-full"
          />
          <div className="grid grid-cols-3 gap-1">
            {(['underline', 'pill', 'bracket'] as const).map((v) => (
              <button
                key={v}
                type="button"
                data-active={(el.variant ?? 'underline') === v}
                onClick={() => updateElement(el.id, { variant: v })}
                className="prop-btn capitalize text-[10.5px]"
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      )}

      {el.kind === 'table' && (
        <div className="space-y-2 pt-2 border-t border-hair">
          <label className="space-y-1 block">
            <span className="text-[10.5px] text-[#9e8588] block">Columns</span>
            <input
              type="text"
              value={(el.columns ?? []).join(', ')}
              onChange={(e) =>
                updateElement(el.id, {
                  columns: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="prop-input w-full text-[11px]"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-[10.5px] text-[#9e8588] block">Rows (use |)</span>
            <textarea
              rows={3}
              value={(el.rows ?? []).join('\n')}
              onChange={(e) =>
                updateElement(el.id, {
                  rows: e.target.value.split('\n').filter((r) => r.length > 0),
                })
              }
              className="prop-input w-full h-auto py-1.5 font-mono text-[10.5px] leading-snug"
            />
          </label>
        </div>
      )}

      {/* Borders (for boxes / frames) */}
      {(el.kind === 'box' || el.kind === 'list' || el.kind === 'sparkline' || el.kind === 'table' || el.kind === 'input' || el.kind === 'badge') && (
        <div className="space-y-1.5 pt-2 border-t border-hair">
          <span className="text-[11px] text-[#9e8588] block">Border</span>
          <div className="grid grid-cols-5 gap-1">
            {BORDERS.map((b) => (
              <button
                key={b}
                type="button"
                data-active={el.border === b}
                onClick={() => updateElement(el.id, { border: b })}
                className="prop-btn text-[10px]"
                title={b}
              >
                {b === 'none' ? '∅' : b === 'single' ? '┌' : b === 'rounded' ? '╭' : b === 'double' ? '╔' : '+'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Layer order */}
      <div className="space-y-1.5 pt-2 border-t border-hair">
        <span className="text-[11px] text-[#9e8588] block">Layers</span>
        <div className="grid grid-cols-4 gap-1">
          <button type="button" onClick={() => moveLayer(el.id, 'back')} className="prop-btn" title="Send to back">
            ⤓
          </button>
          <button type="button" onClick={() => moveLayer(el.id, 'backward')} className="prop-btn" title="Send backward">
            ↓
          </button>
          <button type="button" onClick={() => moveLayer(el.id, 'forward')} className="prop-btn" title="Bring forward">
            ↑
          </button>
          <button type="button" onClick={() => moveLayer(el.id, 'front')} className="prop-btn" title="Bring to front">
            ⤒
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-hair">
        <button type="button" onClick={duplicateSelected} className="prop-btn">
          Duplicate
        </button>
        <button type="button" onClick={deleteSelected} className="prop-btn text-[#e5989b]">
          Delete
        </button>
      </div>
    </aside>
  );
};
