import { isBoxDrawingChar, renderFreeformScene, type FreeformElement } from '@tuicraft/core';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { renderFigletToCells } from '../raster/figletFonts';
import { rasterizeArt } from '../raster/rasterize';
import { useFreeformStore } from '../store/freeformStore';
import { drawBoxGlyph } from './canvasBox';

const BASE_FONT_SIZE = 14;
const HANDLE_RADIUS = 5;
const ROSE = '#aa5e7a';
const WINE = '#7c0e44';
const CREAM = '#f2dace';

type HandleKind = 'nw' | 'ne' | 'sw' | 'se';

interface DragAction {
  kind: 'move' | HandleKind;
  id: string;
  startX: number;
  startY: number;
  initEl: { x: number; y: number; width: number; height: number };
}

export const FreeformCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragAction | null>(null);
  const [hoverHandle, setHoverHandle] = useState<HandleKind | 'move' | null>(null);

  const scene = useFreeformStore((s) => s.scene);
  const tool = useFreeformStore((s) => s.tool);
  const selectedId = useFreeformStore((s) => s.selectedId);
  const editingTextId = useFreeformStore((s) => s.editingTextId);
  const showGrid = useFreeformStore((s) => s.showGrid);
  const zoom = useFreeformStore((s) => s.zoom);

  const select = useFreeformStore((s) => s.select);
  const addElementAt = useFreeformStore((s) => s.addElementAt);
  const setEditingTextId = useFreeformStore((s) => s.setEditingTextId);
  const updateElement = useFreeformStore((s) => s.updateElement);
  const commitSnapshot = useFreeformStore((s) => s.commitSnapshot);
  const moveElementLive = useFreeformStore((s) => s.moveElementLive);
  const resizeElementLive = useFreeformStore((s) => s.resizeElementLive);
  const bakeCellsSilent = useFreeformStore((s) => s.bakeCellsSilent);

  const metrics = useMemo(() => {
    const fontSize = Math.max(9, Math.round(BASE_FONT_SIZE * zoom));
    const cellW = Math.max(6, Math.round(fontSize * 0.62));
    const cellH = Math.max(12, Math.round(fontSize * 1.42));
    return { fontSize, cellW, cellH };
  }, [zoom]);

  const buffer = useMemo(() => renderFreeformScene(scene), [scene]);

  const totalW = scene.width * metrics.cellW;
  const totalH = scene.height * metrics.cellH;

  // Auto-bake Braille / Half-Block banners & images when resized or changed
  const bakeKeyRef = useRef<Map<string, string>>(new Map());
  useEffect(() => {
    let cancelled = false;
    for (const el of scene.elements) {
      const needsBake =
        el.kind === 'image' ||
        (el.kind === 'banner' && (el.bannerStyle === 'ascii' || el.bannerStyle === 'braille' || el.bannerStyle === 'half_block'));
      if (!needsBake) continue;

      const b = el.border !== 'none' && el.width >= 2 && el.height >= 2 ? 1 : 0;
      const gw = Math.max(2, el.width - 2 * b);
      const gh = Math.max(1, el.height - 2 * b);

      // Authentic offline FIGlet character typography for ASCII mode — scales live to fit resized box!
      if (el.kind === 'banner' && el.bannerStyle === 'ascii') {
        const fontId = el.fontFamily || 'NV Script';
        const key = `figlet|${fontId}|${gw}x${gh}|${el.text ?? 'Nightfall'}|${el.fg}|${el.gradientEnd ?? ''}`;
        if (bakeKeyRef.current.get(el.id) === key && el.cells && el.cells.length > 0) continue;
        bakeKeyRef.current.set(el.id, key);
        const res = renderFigletToCells(
          el.text ?? 'Nightfall',
          fontId,
          el.fg ?? '#f2dace',
          el.gradientEnd,
          gw,
          gh,
        );
        bakeCellsSilent(el.id, res.gridWidth, res.gridHeight, res.cells);
        continue;
      }

      const mode =
        el.kind === 'image'
          ? 'half_block'
          : el.bannerStyle === 'half_block'
            ? 'half_block'
            : 'braille';
      const key = `${el.kind}|${mode}|${gw}x${gh}|${el.text ?? ''}|${el.fontFamily ?? 'Syne'}|${el.fg}|${el.gradientEnd ?? ''}|${el.threshold ?? 135}|${(el.imageDataUrl ?? '').length}`;

      const hasValid =
        el.gridWidth === gw &&
        el.gridHeight === gh &&
        Array.isArray(el.cells) &&
        el.cells.length === gw * gh;

      if (hasValid && bakeKeyRef.current.get(el.id) === key) continue;
      bakeKeyRef.current.set(el.id, key);

      void rasterizeArt({
        source: el.kind === 'image' ? 'image' : 'text',
        renderMode: mode,
        gridWidth: gw,
        gridHeight: gh,
        text: el.text ?? 'tuicraft',
        fontFamily: el.fontFamily ?? 'Syne',
        fgColor: el.fg ?? '#f2dace',
        gradientEndColor: el.gradientEnd,
        imageDataUrl: el.imageDataUrl,
        threshold: el.threshold ?? 135,
      }).then((res) => {
        if (!cancelled) {
          bakeCellsSilent(el.id, res.gridWidth, res.gridHeight, res.cells);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [scene.elements, bakeCellsSilent]);

  // Paint terminal CellBuffer with gap-free vector box-drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(totalW * dpr);
    canvas.height = Math.round(totalH * dpr);
    canvas.style.width = `${totalW}px`;
    canvas.style.height = `${totalH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { cellW, cellH, fontSize } = metrics;

    // Backgrounds
    for (let y = 0; y < buffer.height; y++) {
      const py = y * cellH;
      for (let x = 0; x < buffer.width; x++) {
        const cell = buffer.cells[y * buffer.width + x]!;
        ctx.fillStyle = cell.bg;
        ctx.fillRect(x * cellW, py, cellW, cellH);
      }
    }

    // Optional faint character grid
    if (showGrid) {
      ctx.strokeStyle = 'rgba(242, 218, 206, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < buffer.width; x++) {
        const px = x * cellW + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, totalH);
      }
      for (let y = 1; y < buffer.height; y++) {
        const py = y * cellH + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(totalW, py);
      }
      ctx.stroke();
    }

    // Vector box-drawing + crisp monospace glyphs
    const regularFont = `${fontSize}px "SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace`;
    const boldFont = `600 ${fontSize}px "SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace`;
    const italicFont = `italic ${fontSize}px "SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace`;
    let activeFont = '';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    for (let y = 0; y < buffer.height; y++) {
      const py = y * cellH;
      for (let x = 0; x < buffer.width; x++) {
        const cell = buffer.cells[y * buffer.width + x]!;
        if (cell.char === ' ') continue;
        const px = x * cellW;

        if (isBoxDrawingChar(cell.char)) {
          drawBoxGlyph(ctx, cell.char, px, py, cellW, cellH, cell.fg, Math.max(1, zoom * 1.15));
          continue;
        }

        const nextFont = cell.bold ? boldFont : cell.italic ? italicFont : regularFont;
        if (nextFont !== activeFont) {
          ctx.font = nextFont;
          activeFont = nextFont;
        }
        ctx.fillStyle = cell.fg;
        ctx.fillText(cell.char, px + cellW / 2, py + cellH / 2 + 0.5);

        if (cell.underline) {
          ctx.fillRect(px, py + cellH - 2, cellW, 1);
        }
      }
    }

    // Selection frame & 4 corner resize handles
    const selEl = selectedId ? scene.elements.find((e) => e.id === selectedId) : undefined;
    if (selEl && selEl.id !== editingTextId) {
      const sx = selEl.x * cellW;
      const sy = selEl.y * cellH;
      const sw = selEl.width * cellW;
      const sh = selEl.height * cellH;

      ctx.strokeStyle = ROSE;
      ctx.lineWidth = 1.25;
      ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);

      const corners: Array<[number, number]> = [
        [sx, sy],
        [sx + sw, sy],
        [sx, sy + sh],
        [sx + sw, sy + sh],
      ];
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.rect(cx - 3.5, cy - 3.5, 7, 7);
        ctx.fillStyle = '#08080a';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = CREAM;
        ctx.stroke();
      }
    }
  }, [buffer, metrics, totalW, totalH, showGrid, selectedId, editingTextId, scene.elements, zoom]);

  const toCanvasPx = (e: React.PointerEvent<HTMLCanvasElement>): { px: number; py: number } => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { px: e.clientX - r.left, py: e.clientY - r.top };
  };

  const hitHandle = (px: number, py: number, el: FreeformElement): HandleKind | null => {
    const sx = el.x * metrics.cellW;
    const sy = el.y * metrics.cellH;
    const sw = el.width * metrics.cellW;
    const sh = el.height * metrics.cellH;
    const pts: Array<[HandleKind, number, number]> = [
      ['nw', sx, sy],
      ['ne', sx + sw, sy],
      ['sw', sx, sy + sh],
      ['se', sx + sw, sy + sh],
    ];
    for (const [kind, hx, hy] of pts) {
      if (Math.abs(px - hx) <= HANDLE_RADIUS + 3 && Math.abs(py - hy) <= HANDLE_RADIUS + 3) {
        return kind;
      }
    }
    return null;
  };

  // Hit-test topmost element first (ignore giant outer border frame unless user clicks its border edge!)
  const hitElement = (px: number, py: number): FreeformElement | null => {
    const { cellW, cellH } = metrics;
    for (let i = scene.elements.length - 1; i >= 0; i--) {
      const el = scene.elements[i]!;
      const x0 = el.x * cellW;
      const y0 = el.y * cellH;
      const x1 = x0 + el.width * cellW;
      const y1 = y0 + el.height * cellH;
      if (px < x0 - 3 || px > x1 + 3 || py < y0 - 3 || py > y1 + 3) continue;

      // For hollow empty boxes (like the outer screen frame), only hit the border edge!
      if (el.kind === 'box' && !el.bg && !el.text) {
        const edge = Math.max(8, cellW);
        const onEdge =
          px <= x0 + edge || px >= x1 - edge || py <= y0 + edge || py >= y1 - edge;
        if (!onEdge) continue;
      }
      return el;
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (e.button !== 0) return;
    const { px, py } = toCanvasPx(e);
    const gx = Math.floor(px / metrics.cellW);
    const gy = Math.floor(py / metrics.cellH);

    // Excalidraw click-to-place mode
    if (tool !== 'select') {
      addElementAt(tool, gx, gy);
      return;
    }

    // Check resize handle on selected element first
    const selEl = selectedId ? scene.elements.find((el) => el.id === selectedId) : undefined;
    if (selEl) {
      const h = hitHandle(px, py, selEl);
      if (h) {
        commitSnapshot();
        dragRef.current = {
          kind: h,
          id: selEl.id,
          startX: gx,
          startY: gy,
          initEl: { x: selEl.x, y: selEl.y, width: selEl.width, height: selEl.height },
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }

    const hit = hitElement(px, py);
    if (hit) {
      select(hit.id);
      commitSnapshot();
      dragRef.current = {
        kind: 'move',
        id: hit.id,
        startX: gx,
        startY: gy,
        initEl: { x: hit.x, y: hit.y, width: hit.width, height: hit.height },
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      select(null);
      setEditingTextId(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    const { px, py } = toCanvasPx(e);
    const gx = Math.floor(px / metrics.cellW);
    const gy = Math.floor(py / metrics.cellH);

    if (dragRef.current) {
      const d = dragRef.current;
      const dx = gx - d.startX;
      const dy = gy - d.startY;
      if (d.kind === 'move') {
        moveElementLive(d.id, d.initEl.x + dx, d.initEl.y + dy);
      } else {
        let nx = d.initEl.x;
        let ny = d.initEl.y;
        let nw = d.initEl.width;
        let nh = d.initEl.height;
        if (d.kind === 'se' || d.kind === 'ne') nw = d.initEl.width + dx;
        if (d.kind === 'se' || d.kind === 'sw') nh = d.initEl.height + dy;
        if (d.kind === 'nw' || d.kind === 'sw') {
          nx = d.initEl.x + dx;
          nw = d.initEl.width - dx;
        }
        if (d.kind === 'nw' || d.kind === 'ne') {
          ny = d.initEl.y + dy;
          nh = d.initEl.height - dy;
        }
        resizeElementLive(d.id, nx, ny, nw, nh);
      }
      return;
    }

    if (tool !== 'select') {
      setHoverHandle(null);
      return;
    }

    const selEl = selectedId ? scene.elements.find((el) => el.id === selectedId) : undefined;
    if (selEl) {
      const h = hitHandle(px, py, selEl);
      if (h) {
        setHoverHandle(h);
        return;
      }
    }
    setHoverHandle(hitElement(px, py) ? 'move' : null);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (dragRef.current) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>): void => {
    const r = canvasRef.current!.getBoundingClientRect();
    const hit = hitElement(e.clientX - r.left, e.clientY - r.top);
    if (hit && (hit.kind === 'text' || hit.kind === 'banner')) {
      setEditingTextId(hit.id);
    }
  };

  const cursorClass =
    tool !== 'select'
      ? 'cursor-crosshair'
      : hoverHandle === 'nw' || hoverHandle === 'se'
        ? 'cursor-nwse-resize'
        : hoverHandle === 'ne' || hoverHandle === 'sw'
          ? 'cursor-nesw-resize'
          : hoverHandle === 'move'
            ? 'cursor-move'
            : 'cursor-default';

  const editingEl = editingTextId ? scene.elements.find((e) => e.id === editingTextId) : undefined;

  return (
    <main className="relative h-full w-full bg-[#08080a] overflow-auto flex items-center justify-center p-16 select-none">
      <div className="relative shadow-[0_30px_100px_rgba(0,0,0,0.85)]">
        <canvas
          ref={canvasRef}
          className={`block ${cursorClass}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onDoubleClick={handleDoubleClick}
        />

        {/* Inline text editor directly on the canvas on double-click */}
        {editingEl && (
          <textarea
            autoFocus
            value={editingEl.text ?? ''}
            onChange={(e) => {
              const val = e.target.value;
              const lines = val.split('\n');
              updateElement(editingEl.id, {
                text: val,
                width: Math.max(editingEl.width, ...lines.map((l) => l.length + 2)),
                height: Math.max(editingEl.height, lines.length),
                cells: [],
              });
            }}
            onBlur={() => setEditingTextId(null)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey && editingEl.kind === 'banner')) {
                e.preventDefault();
                setEditingTextId(null);
              }
            }}
            style={{
              position: 'absolute',
              left: editingEl.x * metrics.cellW,
              top: editingEl.y * metrics.cellH,
              width: Math.max(120, editingEl.width * metrics.cellW),
              height: Math.max(metrics.cellH + 6, editingEl.height * metrics.cellH),
              fontSize: metrics.fontSize,
              lineHeight: `${metrics.cellH}px`,
              color: editingEl.fg,
              backgroundColor: 'rgba(18, 12, 16, 0.92)',
              border: `1.5px solid ${WINE}`,
              outline: 'none',
              padding: '0 2px',
              margin: 0,
              resize: 'none',
            }}
            className="font-mono rounded-sm"
          />
        )}
      </div>
    </main>
  );
};
