import {
  isBoxDrawingChar,
  renderFreeformScene,
  type ColorMode,
  type FreeformElement,
  type FreeformScene,
} from '@tuicraft/core';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFreeformStore } from '../store/freeformStore';
import { drawBoxGlyph } from './canvasBox';

interface TerminalTestModalProps {
  open: boolean;
  onClose: () => void;
}

type StressMode = 'normal' | 'empty' | 'overflow';

const BREAKPOINTS = [
  { label: '60×20', note: 'tmux', w: 60, h: 20 },
  { label: '80×24', note: 'classic', w: 80, h: 24 },
  { label: '120×36', note: 'laptop', w: 120, h: 36 },
  { label: '200×50', note: 'wide', w: 200, h: 50 },
] as const;

const COLOR_MODES: Array<{ id: ColorMode; label: string }> = [
  { id: 'truecolor', label: 'TrueColor' },
  { id: 'ansi256', label: '256-color' },
  { id: 'ansi16', label: '16-color' },
  { id: 'ascii', label: 'ASCII' },
];

const STRESS_MODES: Array<{ id: StressMode; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'empty', label: 'Empty' },
  { id: 'overflow', label: 'Overflow' },
];

function applyStressToScene(
  base: FreeformScene,
  width: number,
  height: number,
  stress: StressMode,
  selectedIndices: Record<string, number>,
  sliderOverrides: Record<string, number>,
  tabOverrides: Record<string, number>,
): FreeformScene {
  const elements: FreeformElement[] = base.elements.map((el) => {
    const copy: FreeformElement = { ...el };

    // Keep outer full-screen frames responsive to resize test presets
    if (el.kind === 'box' && el.x === 0 && el.y === 0 && el.width >= base.width - 2 && el.height >= base.height - 2) {
      copy.width = width;
      copy.height = height;
    }

    if (selectedIndices[el.id] !== undefined) {
      copy.selectedIndex = selectedIndices[el.id];
    }
    if (sliderOverrides[el.id] !== undefined) {
      copy.value = sliderOverrides[el.id];
    }
    if (tabOverrides[el.id] !== undefined) {
      copy.activeIndex = tabOverrides[el.id];
    }

    if (stress === 'empty') {
      if (el.kind === 'list') copy.items = [];
      if (el.kind === 'table') copy.rows = [];
      if (el.kind === 'sparkline') copy.data = [];
      if (el.kind === 'slider') copy.value = 0;
      if (el.kind === 'text') copy.text = '';
    } else if (stress === 'overflow') {
      if (el.kind === 'list') {
        const seed = el.items && el.items.length > 0 ? el.items : ['Sample item'];
        copy.items = Array.from({ length: 110 }, (_, i) => `${i + 1}. ${seed[i % seed.length]} — extended overflow entry string`);
      }
      if (el.kind === 'table') {
        const seed = el.rows && el.rows.length > 0 ? el.rows : ['svc|running|99%'];
        copy.rows = Array.from({ length: 110 }, (_, i) => `${i + 1}-${seed[i % seed.length]}-overflow`);
      }
      if (el.kind === 'text') {
        copy.text = `${el.text ?? 'Text'} `.repeat(6).trim();
      }
      if (el.kind === 'slider') copy.value = 100;
      if (el.kind === 'sparkline') {
        copy.data = Array.from({ length: 120 }, (_, i) => ((i * 29) % 100) + 1);
      }
    }

    return copy;
  });

  return {
    ...base,
    width,
    height,
    elements,
  };
}

export const TerminalTestModal: React.FC<TerminalTestModalProps> = ({ open, onClose }) => {
  const baseScene = useFreeformStore((s) => s.scene);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const resizeDragRef = useRef<{ startX: number; startY: number; startW: number; startH: number } | null>(null);

  const [cols, setCols] = useState(baseScene.width);
  const [rows, setRows] = useState(baseScene.height);
  const [colorMode, setColorMode] = useState<ColorMode>('truecolor');
  const [stress, setStress] = useState<StressMode>('normal');
  const [focusIdx, setFocusIdx] = useState(0);
  const [selectedIndices, setSelectedIndices] = useState<Record<string, number>>({});
  const [sliderOverrides, setSliderOverrides] = useState<Record<string, number>>({});
  const [tabOverrides, setTabOverrides] = useState<Record<string, number>>({});

  useEffect(() => {
    if (open) {
      setCols(baseScene.width);
      setRows(baseScene.height);
      setFocusIdx(0);
      setSelectedIndices({});
      setSliderOverrides({});
      setTabOverrides({});
    }
  }, [open, baseScene.width, baseScene.height]);

  const focusables = useMemo(
    () =>
      baseScene.elements.filter((e) =>
        e.kind === 'list' || e.kind === 'table' || e.kind === 'tabs' || e.kind === 'slider' || e.kind === 'input',
      ),
    [baseScene.elements],
  );
  const activeEl = focusables[focusIdx % Math.max(1, focusables.length)];

  const testScene = useMemo(
    () => applyStressToScene(baseScene, cols, rows, stress, selectedIndices, sliderOverrides, tabOverrides),
    [baseScene, cols, rows, stress, selectedIndices, sliderOverrides, tabOverrides],
  );

  const buffer = useMemo(() => renderFreeformScene(testScene, colorMode), [testScene, colorMode]);

  // Scale font automatically for huge 200x50 viewports so everything stays legible
  const cellMetrics = useMemo(() => {
    const fontSize = cols >= 160 ? 9 : cols >= 115 ? 11 : 13;
    const cellW = Math.max(5, Math.round(fontSize * 0.62));
    const cellH = Math.max(10, Math.round(fontSize * 1.4));
    return { fontSize, cellW, cellH };
  }, [cols]);

  // Keyboard simulation inside the Test Lab
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (focusables.length === 0 || !activeEl) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        setFocusIdx((prev) =>
          e.shiftKey
            ? (prev - 1 + focusables.length) % focusables.length
            : (prev + 1) % focusables.length,
        );
        return;
      }

      if ((e.key === 'j' || e.key === 'ArrowDown') && (activeEl.kind === 'list' || activeEl.kind === 'table')) {
        e.preventDefault();
        const maxLen =
          activeEl.kind === 'list'
            ? (stress === 'overflow' ? 110 : (activeEl.items?.length ?? 3))
            : (stress === 'overflow' ? 110 : (activeEl.rows?.length ?? 2));
        setSelectedIndices((m) => ({
          ...m,
          [activeEl.id]: Math.min(Math.max(0, maxLen - 1), (m[activeEl.id] ?? activeEl.selectedIndex ?? 0) + 1),
        }));
      } else if ((e.key === 'k' || e.key === 'ArrowUp') && (activeEl.kind === 'list' || activeEl.kind === 'table')) {
        e.preventDefault();
        setSelectedIndices((m) => ({
          ...m,
          [activeEl.id]: Math.max(0, (m[activeEl.id] ?? activeEl.selectedIndex ?? 0) - 1),
        }));
      } else if ((e.key === 'l' || e.key === 'ArrowRight') && activeEl.kind === 'slider') {
        e.preventDefault();
        setSliderOverrides((m) => ({
          ...m,
          [activeEl.id]: Math.min(100, (m[activeEl.id] ?? activeEl.value ?? 35) + 5),
        }));
      } else if ((e.key === 'h' || e.key === 'ArrowLeft') && activeEl.kind === 'slider') {
        e.preventDefault();
        setSliderOverrides((m) => ({
          ...m,
          [activeEl.id]: Math.max(0, (m[activeEl.id] ?? activeEl.value ?? 35) - 5),
        }));
      } else if ((e.key === 'l' || e.key === 'ArrowRight') && activeEl.kind === 'tabs') {
        e.preventDefault();
        const count = activeEl.items?.length ?? 3;
        setTabOverrides((m) => ({
          ...m,
          [activeEl.id]: ((m[activeEl.id] ?? activeEl.activeIndex ?? 0) + 1) % count,
        }));
      } else if ((e.key === 'h' || e.key === 'ArrowLeft') && activeEl.kind === 'tabs') {
        e.preventDefault();
        const count = activeEl.items?.length ?? 3;
        setTabOverrides((m) => ({
          ...m,
          [activeEl.id]: ((m[activeEl.id] ?? activeEl.activeIndex ?? 0) - 1 + count) % count,
        }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, focusables.length, activeEl, stress]);

  // Paint Test Lab canvas
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { cellW, cellH, fontSize } = cellMetrics;
    const tw = buffer.width * cellW;
    const th = buffer.height * cellH;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(tw * dpr);
    canvas.height = Math.round(th * dpr);
    canvas.style.width = `${tw}px`;
    canvas.style.height = `${th}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (let y = 0; y < buffer.height; y++) {
      for (let x = 0; x < buffer.width; x++) {
        const c = buffer.cells[y * buffer.width + x]!;
        ctx.fillStyle = c.bg;
        ctx.fillRect(x * cellW, y * cellH, cellW, cellH);
      }
    }

    const reg = `${fontSize}px "SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace`;
    const bld = `600 ${fontSize}px "SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace`;
    const itl = `italic ${fontSize}px "SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace`;
    let cur = '';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let y = 0; y < buffer.height; y++) {
      for (let x = 0; x < buffer.width; x++) {
        const c = buffer.cells[y * buffer.width + x]!;
        if (c.char === ' ') continue;
        const px = x * cellW;
        const py = y * cellH;
        if (isBoxDrawingChar(c.char)) {
          drawBoxGlyph(ctx, c.char, px, py, cellW, cellH, c.fg, 1.1);
          continue;
        }
        const f = c.bold ? bld : c.italic ? itl : reg;
        if (f !== cur) {
          ctx.font = f;
          cur = f;
        }
        ctx.fillStyle = c.fg;
        ctx.fillText(c.char, px + cellW / 2, py + cellH / 2 + 0.5);
        if (c.underline) ctx.fillRect(px, py + cellH - 2, cellW, 1);
      }
    }

    // Highlight currently focused interactive element
    if (activeEl) {
      ctx.strokeStyle = '#d49a9a';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(
        activeEl.x * cellW + 0.5,
        activeEl.y * cellH + 0.5,
        activeEl.width * cellW - 1,
        activeEl.height * cellH - 1,
      );
      ctx.setLineDash([]);
    }
  }, [open, buffer, cellMetrics, activeEl]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-5"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-label="Terminal Test Lab"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-[96vw] max-h-[94vh] rounded-2xl bg-[#120f12] border border-[#3a2631] shadow-[0_32px_100px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
      >
        {/* Top control strip */}
        <div className="px-4 py-2.5 border-b border-hair flex flex-wrap items-center justify-between gap-3 select-none">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[13px] font-semibold text-cream">Test Drive</span>
            <span className="font-mono text-[11px] text-blush tabular-nums">
              {cols}×{rows}
            </span>

            <div className="flex items-center gap-1">
              {BREAKPOINTS.map((bp) => (
                <button
                  key={bp.label}
                  type="button"
                  data-active={cols === bp.w && rows === bp.h}
                  onClick={() => {
                    setCols(bp.w);
                    setRows(bp.h);
                  }}
                  title={`${bp.label} (${bp.note})`}
                  className="prop-btn px-2 font-mono text-[10.5px]"
                >
                  {bp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1">
              {COLOR_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-active={colorMode === m.id}
                  onClick={() => setColorMode(m.id)}
                  className="prop-btn px-2 text-[10.5px]"
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              {STRESS_MODES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  data-active={stress === s.id}
                  onClick={() => setStress(s.id)}
                  className="prop-btn px-2 text-[10.5px]"
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close test lab"
              className="w-7 h-7 rounded-md text-blush hover:text-cream hover:bg-[#24181f] text-lg flex items-center justify-center"
            >
              ×
            </button>
          </div>
        </div>

        {/* Live terminal viewport with draggable corner resize handle */}
        <div className="flex-1 overflow-auto bg-[#08080a] p-6 flex items-center justify-center">
          <div className="relative border border-[#3a2631] shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
            <canvas ref={canvasRef} className="block" />
            <button
              type="button"
              aria-label="Resize test terminal"
              title="Drag to resize terminal"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                resizeDragRef.current = { startX: e.clientX, startY: e.clientY, startW: cols, startH: rows };
              }}
              onPointerMove={(e) => {
                if (!resizeDragRef.current) return;
                const d = resizeDragRef.current;
                const dw = Math.round((e.clientX - d.startX) / cellMetrics.cellW);
                const dh = Math.round((e.clientY - d.startY) / cellMetrics.cellH);
                setCols(Math.max(24, Math.min(220, d.startW + dw)));
                setRows(Math.max(10, Math.min(60, d.startH + dh)));
              }}
              onPointerUp={(e) => {
                resizeDragRef.current = null;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              className="w-4 h-4 bg-rose border border-cream rounded-sm cursor-nwse-resize absolute -bottom-2 -right-2"
            />
          </div>
        </div>

        {/* Compact hint footer */}
        <div className="px-4 py-2 border-t border-hair flex items-center justify-between text-[11px] text-[#9e8588] select-none">
          <span>
            Tab cycle focus · j/k scroll lists & tables · h/l scrub slider & tabs · Drag corner to resize
          </span>
          <span className="font-mono text-blush">
            {activeEl ? `focus: ${activeEl.kind}` : 'no interactive elements'}
          </span>
        </div>
      </div>
    </div>
  );
};
