import { isBoxDrawingChar, resolveLayoutTree, type LayoutDivider, type Rect } from '@tuicraft/core';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { renderPreviewFrame } from '../store/previewRenderer';
import { useSceneStore } from '../store/sceneStore';
import { drawBoxGlyph } from './canvasBox';

const RULER_LEFT = 28;
const RULER_TOP = 20;
const BASE_FONT_SIZE = 13;
const DIVIDER_HIT_PX = 6;
const SIGNAL = '#f26430';

interface DragState {
  divider: LayoutDivider;
  startPointer: number;
  initBeforeCells: number;
  pairTotalCells: number;
}

function hitRect(
  px: number,
  py: number,
  rect: Rect,
  cellW: number,
  cellH: number,
  ox: number,
  oy: number,
): boolean {
  const rx = ox + rect.x * cellW;
  const ry = oy + rect.y * cellH;
  return px >= rx && px < rx + rect.width * cellW && py >= ry && py < ry + rect.height * cellH;
}

export const CanvasViewport: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const scene = useSceneStore((s) => s.scene);
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const hoveredNodeId = useSceneStore((s) => s.hoveredNodeId);
  const activeModalId = useSceneStore((s) => s.activeModalId);
  const showGrid = useSceneStore((s) => s.showGrid);
  const showRulers = useSceneStore((s) => s.showRulers);
  const zoom = useSceneStore((s) => s.zoom);

  const selectNode = useSceneStore((s) => s.selectNode);
  const setHoveredNode = useSceneStore((s) => s.setHoveredNode);
  const commitSnapshot = useSceneStore((s) => s.commitSnapshot);
  const resizeDividerLive = useSceneStore((s) => s.resizeDividerLive);

  const [hoveredDivider, setHoveredDivider] = useState<LayoutDivider | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const metrics = useMemo(() => {
    const fontSize = Math.max(9, Math.round(BASE_FONT_SIZE * zoom));
    const cellW = Math.max(5, Math.round(fontSize * 0.62));
    const cellH = Math.max(10, Math.round(fontSize * 1.4));
    return { fontSize, cellW, cellH };
  }, [zoom]);

  const frame = useMemo(
    () => renderPreviewFrame(scene, activeModalId),
    [scene, activeModalId],
  );

  const originX = showRulers ? RULER_LEFT : 0;
  const originY = showRulers ? RULER_TOP : 0;
  const gridW = scene.width * metrics.cellW;
  const gridH = scene.height * metrics.cellH;
  const totalW = originX + gridW;
  const totalH = originY + gridH;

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
    const { buffer, layout, modalRect, activeModal } = frame;

    // Neutral dark drafting frame
    ctx.fillStyle = '#151515';
    ctx.fillRect(0, 0, totalW, totalH);

    // Optional coordinate rulers
    if (showRulers) {
      ctx.fillStyle = '#181818';
      ctx.fillRect(0, 0, totalW, originY);
      ctx.fillRect(0, 0, originX, totalH);

      ctx.strokeStyle = '#2b2b2b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, originY - 0.5);
      ctx.lineTo(totalW, originY - 0.5);
      ctx.moveTo(originX - 0.5, 0);
      ctx.lineTo(originX - 0.5, totalH);
      ctx.stroke();

      ctx.font = '10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = '#75716a';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      for (let x = 0; x <= scene.width; x += 10) {
        const px = originX + x * cellW;
        if (x < scene.width) ctx.fillText(String(x), px + 3, originY / 2);
        ctx.fillStyle = '#3d3d3d';
        ctx.fillRect(px, originY - 4, 1, 4);
        ctx.fillStyle = '#75716a';
      }

      ctx.textAlign = 'right';
      for (let y = 0; y < scene.height; y += 5) {
        const py = originY + y * cellH;
        ctx.fillText(String(y), originX - 5, py + cellH / 2);
        ctx.fillStyle = '#3d3d3d';
        ctx.fillRect(originX - 4, py + Math.floor(cellH / 2), 4, 1);
        ctx.fillStyle = '#75716a';
      }
    }

    // Pass 1: cell backgrounds
    for (let y = 0; y < buffer.height; y++) {
      const py = originY + y * cellH;
      for (let x = 0; x < buffer.width; x++) {
        const cell = buffer.cells[y * buffer.width + x]!;
        ctx.fillStyle = cell.bg;
        ctx.fillRect(originX + x * cellW, py, cellW, cellH);
      }
    }

    // Optional faint character grid
    if (showGrid) {
      ctx.strokeStyle = 'rgba(239, 236, 230, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < buffer.width; x++) {
        const px = originX + x * cellW + 0.5;
        ctx.moveTo(px, originY);
        ctx.lineTo(px, originY + gridH);
      }
      for (let y = 1; y < buffer.height; y++) {
        const py = originY + y * cellH + 0.5;
        ctx.moveTo(originX, py);
        ctx.lineTo(originX + gridW, py);
      }
      ctx.stroke();
    }

    // Pass 2: custom vector box-drawing + monospace glyphs
    const regularFont = `${fontSize}px "JetBrains Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace`;
    const boldFont = `600 ${fontSize}px "JetBrains Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace`;
    const italicFont = `italic ${fontSize}px "JetBrains Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace`;
    let activeFont = '';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    for (let y = 0; y < buffer.height; y++) {
      const py = originY + y * cellH;
      for (let x = 0; x < buffer.width; x++) {
        const cell = buffer.cells[y * buffer.width + x]!;
        if (cell.char === ' ') continue;
        const px = originX + x * cellW;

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

    // Subtle hover outline
    if (hoveredNodeId && hoveredNodeId !== selectedNodeId) {
      const hp = layout.widgetMap.get(hoveredNodeId);
      if (hp) {
        ctx.strokeStyle = 'rgba(242, 100, 48, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(
          originX + hp.rect.x * cellW + 0.5,
          originY + hp.rect.y * cellH + 0.5,
          hp.rect.width * cellW - 1,
          hp.rect.height * cellH - 1,
        );
        ctx.setLineDash([]);
      }
    }

    // Selected widget or modal outline + Signal Orange dimension badge
    let selRect: Rect | null = null;
    let selLabel = '';
    if (selectedNodeId) {
      const sw = layout.widgetMap.get(selectedNodeId);
      if (sw) {
        selRect = sw.rect;
        selLabel = `${sw.widget.title || sw.widget.kind}  ${sw.rect.width}×${sw.rect.height}`;
      } else if (
        activeModal &&
        modalRect &&
        (selectedNodeId === activeModal.root.id || selectedNodeId === activeModal.id)
      ) {
        selRect = modalRect;
        selLabel = `${activeModal.name}  ${modalRect.width}×${modalRect.height}`;
      }
    }

    if (selRect) {
      const sx = originX + selRect.x * cellW;
      const sy = originY + selRect.y * cellH;
      const sw = selRect.width * cellW;
      const sh = selRect.height * cellH;

      ctx.strokeStyle = SIGNAL;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx + 0.75, sy + 0.75, sw - 1.5, sh - 1.5);

      // Corner hardware ticks
      const tick = 6;
      ctx.fillStyle = SIGNAL;
      ctx.fillRect(sx - 1, sy - 1, tick, 2);
      ctx.fillRect(sx - 1, sy - 1, 2, tick);
      ctx.fillRect(sx + sw - tick + 1, sy - 1, tick, 2);
      ctx.fillRect(sx + sw - 1, sy - 1, 2, tick);
      ctx.fillRect(sx - 1, sy + sh - 1, tick, 2);
      ctx.fillRect(sx - 1, sy + sh - tick + 1, 2, tick);
      ctx.fillRect(sx + sw - tick + 1, sy + sh - 1, tick, 2);
      ctx.fillRect(sx + sw - 1, sy + sh - tick + 1, 2, tick);

      ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
      const labelW = ctx.measureText(selLabel).width + 12;
      const pillH = 16;
      const pillX = Math.max(originX, sx + sw - labelW);
      const pillY = sy >= originY + pillH ? sy - pillH : sy + 2;
      ctx.fillStyle = SIGNAL;
      ctx.fillRect(pillX, pillY, labelW, pillH);
      ctx.fillStyle = '#111111';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(selLabel, pillX + 6, pillY + pillH / 2 + 0.5);
    }

    // Active hovered or dragged split divider rail
    const activeDiv = dragRef.current?.divider ?? hoveredDivider;
    if (activeDiv) {
      ctx.fillStyle = SIGNAL;
      if (activeDiv.direction === 'horizontal') {
        ctx.fillRect(
          originX + activeDiv.position * cellW - 1.5,
          originY + activeDiv.spanStart * cellH,
          3,
          activeDiv.spanLength * cellH,
        );
      } else {
        ctx.fillRect(
          originX + activeDiv.spanStart * cellW,
          originY + activeDiv.position * cellH - 1.5,
          activeDiv.spanLength * cellW,
          3,
        );
      }
    }
  }, [
    frame,
    metrics,
    totalW,
    totalH,
    originX,
    originY,
    gridW,
    gridH,
    scene.width,
    scene.height,
    showGrid,
    showRulers,
    hoveredNodeId,
    selectedNodeId,
    hoveredDivider,
    zoom,
  ]);

  const localCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const hitDivider = (px: number, py: number): LayoutDivider | null => {
    if (activeModalId && frame.modalRect && hitRect(px, py, frame.modalRect, metrics.cellW, metrics.cellH, originX, originY)) {
      return null;
    }
    for (const d of frame.layout.dividers) {
      if (d.direction === 'horizontal') {
        const dx = originX + d.position * metrics.cellW;
        const y0 = originY + d.spanStart * metrics.cellH;
        const y1 = y0 + d.spanLength * metrics.cellH;
        if (Math.abs(px - dx) <= DIVIDER_HIT_PX && py >= y0 && py <= y1) return d;
      } else {
        const dy = originY + d.position * metrics.cellH;
        const x0 = originX + d.spanStart * metrics.cellW;
        const x1 = x0 + d.spanLength * metrics.cellW;
        if (Math.abs(py - dy) <= DIVIDER_HIT_PX && px >= x0 && px <= x1) return d;
      }
    }
    return null;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    const { x, y } = localCoords(e);

    if (dragRef.current) {
      const ds = dragRef.current;
      const pos = ds.divider.direction === 'horizontal' ? x : y;
      const cellSize = ds.divider.direction === 'horizontal' ? metrics.cellW : metrics.cellH;
      const deltaCells = Math.round((pos - ds.startPointer) / cellSize);
      resizeDividerLive(
        ds.divider.splitId,
        ds.divider.beforeIndex,
        ds.initBeforeCells + deltaCells,
        ds.pairTotalCells,
        ds.divider.parentUsable,
      );
      return;
    }

    const div = hitDivider(x, y);
    if (div !== hoveredDivider) setHoveredDivider(div);
    if (div) {
      setHoveredNode(null);
      return;
    }

    if (
      activeModalId &&
      frame.activeModal &&
      frame.modalRect &&
      hitRect(x, y, frame.modalRect, metrics.cellW, metrics.cellH, originX, originY)
    ) {
      setHoveredNode(frame.activeModal.root.id);
      return;
    }

    let found: string | null = null;
    for (const w of frame.layout.widgets) {
      if (hitRect(x, y, w.rect, metrics.cellW, metrics.cellH, originX, originY)) {
        found = w.id;
        break;
      }
    }
    if (found !== hoveredNodeId) setHoveredNode(found);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (e.button !== 0) return;
    const { x, y } = localCoords(e);

    const div = hitDivider(x, y);
    if (div) {
      const splitInfo = frame.layout.splits.find((s) => s.id === div.splitId);
      const beforeRect = splitInfo?.childRects[div.beforeIndex];
      const afterRect = splitInfo?.childRects[div.beforeIndex + 1];
      if (beforeRect && afterRect) {
        const initBefore = div.direction === 'horizontal' ? beforeRect.width : beforeRect.height;
        const initAfter = div.direction === 'horizontal' ? afterRect.width : afterRect.height;
        commitSnapshot();
        dragRef.current = {
          divider: div,
          startPointer: div.direction === 'horizontal' ? x : y,
          initBeforeCells: initBefore,
          pairTotalCells: initBefore + initAfter,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      return;
    }

    if (
      activeModalId &&
      frame.activeModal &&
      frame.modalRect &&
      hitRect(x, y, frame.modalRect, metrics.cellW, metrics.cellH, originX, originY)
    ) {
      selectNode(frame.activeModal.root.id);
      return;
    }

    for (const w of frame.layout.widgets) {
      if (hitRect(x, y, w.rect, metrics.cellW, metrics.cellH, originX, originY)) {
        selectNode(w.id);
        return;
      }
    }
    selectNode(null);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (dragRef.current) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  // Quiet bottom-right status pill showing active selection & cells
  const statusLabel = useMemo(() => {
    if (!selectedNodeId) return `${scene.width}×${scene.height} cells`;
    const layout = resolveLayoutTree(scene.root, { x: 0, y: 0, width: scene.width, height: scene.height });
    const w = layout.widgetMap.get(selectedNodeId);
    if (w) return `${w.widget.title || w.widget.kind}  ${w.rect.width}×${w.rect.height}`;
    return selectedNodeId;
  }, [scene, selectedNodeId]);

  const cursorClass = hoveredDivider
    ? hoveredDivider.direction === 'horizontal'
      ? 'cursor-col-resize'
      : 'cursor-row-resize'
    : 'cursor-default';

  return (
    <section
      className="relative flex-1 min-w-0 bg-stage rounded-2xl border border-frame overflow-hidden flex flex-col"
      aria-label="UI editor canvas"
    >
      <div
        className="flex-1 overflow-auto flex items-center justify-center p-7 select-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(239, 236, 230, 0.08) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      >
        <div className="rounded-lg border border-[#2d2d2d] bg-[#151515] shadow-[0_24px_70px_rgba(0,0,0,0.6)] overflow-hidden">
          <canvas
            ref={canvasRef}
            className={`block ${cursorClass}`}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              if (!dragRef.current) {
                setHoveredDivider(null);
                setHoveredNode(null);
              }
            }}
          />
        </div>
      </div>

      {/* Minimal floating corner telemetry chip */}
      <div className="pointer-events-none absolute bottom-3.5 right-4 flex items-center gap-2">
        <span className="h-6 px-2.5 rounded-md bg-panel/95 border border-frame text-[11px] font-mono text-ink flex items-center gap-2 shadow-[1px_2px_0_#050505]">
          <span className="w-1.5 h-1.5 rounded-full bg-signal" />
          <span>{statusLabel}</span>
        </span>
        <span className="h-6 px-2 rounded-md bg-panel/95 border border-frame text-[11px] font-mono text-muted flex items-center tabular-nums shadow-[1px_2px_0_#050505]">
          {Math.round(zoom * 100)}%
        </span>
      </div>

      {/* Subtle shortcut chips in bottom-left */}
      <div className="pointer-events-none hidden lg:flex absolute bottom-3.5 left-4 items-center gap-2.5 text-[11px] text-muted">
        <span className="flex items-center gap-1">
          <span className="keycap">H</span>
          <span>Split</span>
        </span>
        <span className="flex items-center gap-1">
          <span className="keycap">V</span>
          <span>Stack</span>
        </span>
        <span className="flex items-center gap-1">
          <span className="keycap">Del</span>
          <span>Remove</span>
        </span>
        <span className="flex items-center gap-1">
          <span className="keycap">Ctrl+K</span>
          <span>Actions</span>
        </span>
      </div>
    </section>
  );
};
