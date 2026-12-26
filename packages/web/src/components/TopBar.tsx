import { serializeScene } from '@tuicraft/core';
import React from 'react';
import { PRESET_OPTIONS, type PresetId } from '../store/defaultScene';
import { useSceneStore } from '../store/sceneStore';

const SIZES = [
  { label: '60×20', w: 60, h: 20 },
  { label: '80×24', w: 80, h: 24 },
  { label: '92×28', w: 92, h: 28 },
  { label: '120×36', w: 120, h: 36 },
] as const;

export const TopBar: React.FC = () => {
  const scene = useSceneStore((s) => s.scene);
  const canUndo = useSceneStore((s) => s.past.length > 0);
  const canRedo = useSceneStore((s) => s.future.length > 0);
  const showGrid = useSceneStore((s) => s.showGrid);

  const setSceneName = useSceneStore((s) => s.setSceneName);
  const setTerminalSize = useSceneStore((s) => s.setTerminalSize);
  const loadPreset = useSceneStore((s) => s.loadPreset);
  const toggleGrid = useSceneStore((s) => s.toggleGrid);
  const undo = useSceneStore((s) => s.undo);
  const redo = useSceneStore((s) => s.redo);
  const setCommandPaletteOpen = useSceneStore((s) => s.setCommandPaletteOpen);
  const showToast = useSceneStore((s) => s.showToast);

  const handleExport = (): void => {
    const json = serializeScene(scene);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = scene.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'layout';
    a.href = url;
    a.download = `${slug}.tui.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${slug}.tui.json`);
  };

  return (
    <header className="h-11 shrink-0 bg-pane border-b border-hair px-3 flex items-center justify-between gap-3 select-none">
      {/* Left: Brand mark + editable name */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-6 h-6 rounded-md bg-wine border border-rose/60 flex items-center justify-center shrink-0">
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke="#f2dace" strokeWidth="1.4" />
            <line x1="6" y1="1.5" x2="6" y2="12.5" stroke="#d49a9a" strokeWidth="1.2" />
            <line x1="6" y1="7" x2="12.5" y2="7" stroke="#d49a9a" strokeWidth="1.2" />
          </svg>
        </div>
        <span className="font-semibold text-[14px] tracking-[-0.02em] text-cream shrink-0">
          tuicraft
        </span>
        <span className="text-rose/40 text-sm">/</span>
        <input
          type="text"
          aria-label="Project name"
          value={scene.name}
          onChange={(e) => setSceneName(e.target.value)}
          className="h-7 w-40 px-1.5 bg-transparent hover:bg-control focus:bg-control rounded-md text-[12.5px] font-medium text-cream/90 focus:text-cream focus:outline-none truncate"
        />
      </div>

      {/* Right: compact controls + wine Export */}
      <div className="flex items-center gap-1 shrink-0">
        <select
          aria-label="Terminal size"
          value={`${scene.width}x${scene.height}`}
          onChange={(e) => {
            const [w, h] = e.target.value.split('x').map(Number);
            if (w && h) setTerminalSize(w, h);
          }}
          className="h-7 px-2 rounded-md bg-transparent hover:bg-control text-[11.5px] font-mono text-blush hover:text-cream cursor-pointer focus:outline-none"
        >
          {SIZES.map((s) => (
            <option key={s.label} value={`${s.w}x${s.h}`} className="bg-pane text-cream">
              {s.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Load template"
          value=""
          onChange={(e) => {
            if (e.target.value) loadPreset(e.target.value as PresetId);
          }}
          className="h-7 px-2 rounded-md bg-transparent hover:bg-control text-[12px] text-blush hover:text-cream cursor-pointer focus:outline-none"
        >
          <option value="" disabled className="bg-pane text-cream">
            Templates
          </option>
          {PRESET_OPTIONS.map((p) => (
            <option key={p.id} value={p.id} className="bg-pane text-cream">
              {p.name}
            </option>
          ))}
        </select>

        <span className="w-px h-3.5 bg-hair mx-1" />

        <button type="button" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)" className="icon-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14L4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
          </svg>
        </button>
        <button type="button" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)" className="icon-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 14l5-5-5-5" />
            <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
          </svg>
        </button>
        <button type="button" onClick={toggleGrid} data-active={showGrid} title="Toggle grid" className="icon-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
          </svg>
        </button>
        <button type="button" onClick={() => setCommandPaletteOpen(true)} title="Search (Ctrl+K)" className="icon-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </button>

        <span className="w-px h-3.5 bg-hair mx-1" />

        <button type="button" onClick={handleExport} className="btn-wine">
          Export
        </button>
      </div>
    </header>
  );
};
