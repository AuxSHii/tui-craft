import {
  isBoxDrawingChar,
  renderSceneToBuffer,
  type LayoutDivider,
  type Rect,
  type WidgetKind,
} from '@tuicraft/core';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { rasterizeArt } from '../raster/rasterize';
import { useSceneStore } from '../store/sceneStore';
import type { DropZone } from '../store/treeOps';
import { drawBoxGlyph } from './canvasBox';

const RULER_LEFT = 24;
const RULER_TOP = 18;
const BASE_FONT_SIZE = 13;
const DIVIDER_HIT_PX = 6;
const WINE = '#7c0e44';
const ROSE = '#aa5e7a';
const BLUSH = '#d49a9a';
const CREAM = '#f2dace';

interface DragState {
  divider: LayoutDivider;
  startPointer: number;
  initBeforeCells: number;
  pairTotalCells: number;
}

interface DropHover {
  targetId: string;
  rect: Rect;
  zone: DropZone;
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

function computeZone(
  px: number,
  py: number,
  rect: Rect,
  cellW: number,
  cellH: number,
  ox: number,
  oy: number,
): DropZone {
  const rx = ox + rect.x * cellW;
  const ry = oy + rect.y * cellH;
  const u = (px - rx) / Math.max(1, rect.width * cellW);
  const v = (py - ry) / Math.max(1, rect.height * cellH);
  if (u < 0.24) return 'left';
  if (u > 0.76) return 'right';
  if (v < 0.24) return 'top';
  if (v > 0.76) return 'bottom';
  return 'center';
}

export const CanvasViewport: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const scene = useSceneStore((s) => s.scene);
  const activeTool = useSceneStore((s) => s.activeTool);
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
  const insertWidget = useSceneStore((s) => s.insertWidget);
  const bakeRasterCells = useSceneStore((s) => s.bakeRasterCells);

  const [hoveredDivider, setHoveredDivider] = useState<LayoutDivider | null>(null);
  const [hoverZone, setHoverZone] = useState<DropHover | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const metrics = useMemo(() => {
    const fontSize = Math.max(9, Math.round(BASE_FONT_SIZE * zoom));
    const cellW = Math.max(5, Math.round(fontSize * 0.62));
    const cellH = Math.max(10, Math.round(fontSize * 1.4));
    return { fontSize, cellW, cellH };
  }, [zoom]);

  const frame = useMemo(
    () => renderSceneToBuffer(scene, { activeModalId }),
    [scene, activeModalId],
  );

  // Auto-bake RasterArt cell grids whenever text/font/mode/image or live pane size changes
  const lastRasterKeyRef = useRef<Map<string, string>>(new Map());
  useEffect(() => {
    let cancelled = false;
    for (const entry of frame.layout.widgets) {
      const w = entry.widget;
      if (w.kind !== 'raster_art') continue;
      const gw = entry.innerRect.width;
      const gh = entry.innerRect.height;
      if (gw < 2 || gh < 1) continue;

      const source = w.props['source'] === 'image' ? 'image' : 'text';
      const renderMode = w.props['renderMode'] === 'half_block' ? 'half_block' : 'braille';
      const text = typeof w.props['text'] === 'string' ? w.props['text'] : 'tuicraft';
      const fontFamily = typeof w.props['fontFamily'] === 'string' ? w.props['fontFamily'] : 'Pacifico';
      const fontWeight = typeof w.props['fontWeight'] === 'number' ? w.props['fontWeight'] : 700;
      const italic = w.props['italic'] === true;
      const fgColor = typeof w.props['fgColor'] === 'string' ? w.props['fgColor'] : (w.fg ?? '#f2dace');
      const gradientEndColor = typeof w.props['gradientEndColor'] === 'string' ? w.props['gradientEndColor'] : '';
      const imageDataUrl = typeof w.props['imageDataUrl'] === 'string' ? w.props['imageDataUrl'] : '';
      const threshold = typeof w.props['threshold'] === 'number' ? w.props['threshold'] : 110;

      const key = `${source}|${renderMode}|${gw}x${gh}|${text}|${fontFamily}|${fontWeight}|${italic}|${fgColor}|${gradientEndColor}|${threshold}|${imageDataUrl.slice(0, 64)}:${imageDataUrl.length}`;
      const alreadyBaked =
        w.props['gridWidth'] === gw &&
        w.props['gridHeight'] === gh &&
        Array.isArray(w.props['cells']) &&
        w.props['cells'].length === gw * gh;

      if (alreadyBaked && lastRasterKeyRef.current.get(w.id) === key) continue;
      if (lastRasterKeyRef.current.get(w.id) === key && alreadyBaked) continue;
      lastRasterKeyRef.current.set(w.id, key);

      void rasterizeArt({
        source,
        renderMode,
        gridWidth: gw,
        gridHeight: gh,
        text,
        fontFamily,
        fontWeight,
        italic,
        fgColor,
        gradientEndColor: gradientEndColor || undefined,
        imageDataUrl: imageDataUrl || undefined,
        threshold,
      }).then((result) => {
        if (!cancelled) {
          bakeRasterCells(w.id, result.gridWidth, result.gridHeight, result.cells);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [frame.layout.widgets, bakeRasterCells]);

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

    ctx.fillStyle = '#140d11';
    ctx.fillRect(0, 0, totalW, totalH);

    // Subtle warm rulers
    if (showRulers) {
      ctx.fillStyle = '#140d11';
      ctx.fillRect(0, 0, totalW, originY);
      ctx.fillRect(0, 0, originX, totalH);

      ctx.strokeStyle = '#2d1e26';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, originY - 0.5);
      ctx.lineTo(totalW, originY - 0.5);
      ctx.moveTo(originX - 0.5, 0);
      ctx.lineTo(originX - 0.5, totalH);
      ctx.stroke();

      ctx.font = '9px "SF Mono", "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = '#8b6873';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      for (let x = 0; x <= scene.width; x += 10) {
        const px = originX + x * cellW;
        if (x < scene.width) ctx.fillText(String(x), px + 2, originY / 2);
        ctx.fillStyle = '#472c38';
        ctx.fillRect(px, originY - 3, 1, 3);
        ctx.fillStyle = '#8b6873';
      }

      ctx.textAlign = 'right';
      for (let y = 0; y < scene.height; y += 5) {
        const py = originY + y * cellH;
        ctx.fillText(String(y), originX - 4, py + cellH / 2);
        ctx.fillStyle = '#472c38';
        ctx.fillRect(originX - 3, py + Math.floor(cellH / 2), 3, 1);
        ctx.fillStyle = '#8b6873';
      }
    }

    // Backgrounds
    for (let y = 0; y < buffer.height; y++) {
      const py = originY + y * cellH;
      for (let x = 0; x < buffer.width; x++) {
        const cell = buffer.cells[y * buffer.width + x]!;
        ctx.fillStyle = cell.bg;
        ctx.fillRect(originX + x * cellW, py, cellW, cellH);
      }
    }

    // Optional faint grid
    if (showGrid) {
      ctx.strokeStyle = 'rgba(242, 218, 206, 0.05)';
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

    // Vector box-drawing + monospace text glyphs
    const regularFont = `${fontSize}px "SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace`;
    const boldFont = `600 ${fontSize}px "SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace`;
    const italicFont = `italic ${fontSize}px "SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace`;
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

    // Placement or drag-and-drop preview zone in Rose / Wine
    if (hoverZone) {
      const { rect, zone } = hoverZone;
      const rx = originX + rect.x * cellW;
      const ry = originY + rect.y * cellH;
      const rw = rect.width * cellW;
      const rh = rect.height * cellH;

      ctx.fillStyle = 'rgba(124, 14, 68, 0.28)';
      ctx.strokeStyle = BLUSH;
      ctx.lineWidth = 1.5;

      if (zone === 'center') {
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
      } else if (zone === 'left') {
        ctx.fillRect(rx, ry, rw * 0.35, rh);
        ctx.fillStyle = ROSE;
        ctx.fillRect(rx, ry, 3, rh);
      } else if (zone === 'right') {
        ctx.fillRect(rx + rw * 0.65, ry, rw * 0.35, rh);
        ctx.fillStyle = ROSE;
        ctx.fillRect(rx + rw - 3, ry, 3, rh);
      } else if (zone === 'top') {
        ctx.fillRect(rx, ry, rw, rh * 0.35);
        ctx.fillStyle = ROSE;
        ctx.fillRect(rx, ry, rw, 3);
      } else {
        ctx.fillRect(rx, ry + rh * 0.65, rw, rh * 0.35);
        ctx.fillStyle = ROSE;
        ctx.fillRect(rx, ry + rh - 3, rw, 3);
      }
    } else if (hoveredNodeId && hoveredNodeId !== selectedNodeId && activeTool === 'select') {
      const hp = layout.widgetMap.get(hoveredNodeId);
      if (hp) {
        ctx.strokeStyle = 'rgba(212, 154, 154, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(
          originX + hp.rect.x * cellW + 0.5,
          originY + hp.rect.y * cellH + 0.5,
          hp.rect.width * cellW - 1,
          hp.rect.height * cellH - 1,
        );
      }
    }

    // Active selection outline with warm Blush/Cream circular corner handles
    let selRect: Rect | null = null;
    if (selectedNodeId && !hoverZone) {
      const sw = layout.widgetMap.get(selectedNodeId);
      if (sw) selRect = sw.rect;
      else if (activeModal && modalRect && (selectedNodeId === activeModal.root.id || selectedNodeId === activeModal.id)) {
        selRect = modalRect;
      }
    }

    if (selRect) {
      const sx = originX + selRect.x * cellW;
      const sy = originY + selRect.y * cellH;
      const sw = selRect.width * cellW;
      const sh = selRect.height * cellH;

      ctx.strokeStyle = ROSE;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx + 0.75, sy + 0.75, sw - 1.5, sh - 1.5);

      const corners: Array<[number, number]> = [
        [sx + 0.75, sy + 0.75],
        [sx + sw - 0.75, sy + 0.75],
        [sx + 0.75, sy + sh - 0.75],
        [sx + sw - 0.75, sy + sh - 0.75],
      ];
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = CREAM;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = WINE;
        ctx.stroke();
      }
    }

    // Divider drag rail
    const activeDiv = dragRef.current?.divider ?? hoveredDivider;
    if (activeDiv) {
      ctx.fillStyle = BLUSH;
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
    hoverZone,
    activeTool,
    zoom,
  ]);

  const localCoords = (e: { clientX: number; clientY: number }): { x: number; y: number } => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const hitDivider = (px: number, py: number): LayoutDivider | null => {
    if (activeTool !== 'select') return null;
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

    // If a placement tool (like Text, Box, List, etc.) is active, preview its drop zone live
    if (activeTool !== 'select') {
      setHoveredDivider(null);
      for (const w of frame.layout.widgets) {
        if (hitRect(x, y, w.rect, metrics.cellW, metrics.cellH, originX, originY)) {
          const zone = computeZone(x, y, w.rect, metrics.cellW, metrics.cellH, originX, originY);
          setHoverZone({ targetId: w.id, rect: w.rect, zone });
          return;
        }
      }
      setHoverZone(null);
      return;
    }

    if (hoverZone) setHoverZone(null);
    const div = hitDivider(x, y);
    if (div !== hoveredDivider) setHoveredDivider(div);
    if (div) {
      setHoveredNode(null);
      return;
    }

    if (activeModalId && frame.activeModal && frame.modalRect && hitRect(x, y, frame.modalRect, metrics.cellW, metrics.cellH, originX, originY)) {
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

    // Excalidraw click-to-place when a tool is armed!
    if (activeTool !== 'select') {
      for (const w of frame.layout.widgets) {
        if (hitRect(x, y, w.rect, metrics.cellW, metrics.cellH, originX, originY)) {
          const zone = computeZone(x, y, w.rect, metrics.cellW, metrics.cellH, originX, originY);
          insertWidget(w.id, activeTool, zone);
          setHoverZone(null);
          return;
        }
      }
      return;
    }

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

    if (activeModalId && frame.activeModal && frame.modalRect && hitRect(x, y, frame.modalRect, metrics.cellW, metrics.cellH, originX, originY)) {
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

  const handleDragOver = (e: React.DragEvent<HTMLCanvasElement>): void => {
    if (!e.dataTransfer.types.includes('application/tuicraft-widget')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';

    const { x, y } = localCoords(e);
    for (const w of frame.layout.widgets) {
      if (hitRect(x, y, w.rect, metrics.cellW, metrics.cellH, originX, originY)) {
        const zone = computeZone(x, y, w.rect, metrics.cellW, metrics.cellH, originX, originY);
        setHoverZone({ targetId: w.id, rect: w.rect, zone });
        return;
      }
    }
    setHoverZone(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLCanvasElement>): void => {
    e.preventDefault();
    const kind = e.dataTransfer.getData('application/tuicraft-widget') as WidgetKind;
    if (kind && hoverZone) {
      insertWidget(hoverZone.targetId, kind, hoverZone.zone);
    }
    setHoverZone(null);
  };

  const cursorClass =
    activeTool !== 'select'
      ? 'cursor-crosshair'
      : hoveredDivider
        ? hoveredDivider.direction === 'horizontal'
          ? 'cursor-col-resize'
          : 'cursor-row-resize'
        : 'cursor-default';

  return (
    <main
      className="relative flex-1 min-w-0 bg-void overflow-auto flex items-center justify-center p-10 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 40%, rgba(124, 14, 68, 0.10), transparent 60%)',
      }}
      aria-label="UI editor canvas"
    >
      <div className="border border-hair bg-[#140d11] shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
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
              setHoverZone(null);
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={() => setHoverZone(null)}
          onDrop={handleDrop}
        />
      </div>
    </main>
  );
};
