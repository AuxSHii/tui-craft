import { serializeScene } from '@tuicraft/core';
import React, { useRef } from 'react';
import { useSceneStore } from '../store/sceneStore';

const PRESETS = [
  { label: '60×20', w: 60, h: 20, title: 'Compact pane (60×20)' },
  { label: '80×24', w: 80, h: 24, title: 'Standard terminal (80×24)' },
  { label: '92×28', w: 92, h: 28, title: 'Wide terminal (92×28)' },
  { label: '120×36', w: 120, h: 36, title: 'Laptop full (120×36)' },
] as const;

export const TopBar: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);

  const scene = useSceneStore((s) => s.scene);
  const canUndo = useSceneStore((s) => s.past.length > 0);
  const canRedo = useSceneStore((s) => s.future.length > 0);
  const showGrid = useSceneStore((s) => s.showGrid);

  const setSceneName = useSceneStore((s) => s.setSceneName);
  const setTerminalSize = useSceneStore((s) => s.setTerminalSize);
  const toggleGrid = useSceneStore((s) => s.toggleGrid);
  const undo = useSceneStore((s) => s.undo);
  const redo = useSceneStore((s) => s.redo);
  const setCommandPaletteOpen = useSceneStore((s) => s.setCommandPaletteOpen);
  const importSceneJson = useSceneStore((s) => s.importSceneJson);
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

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = importSceneJson(text);
      if (!res.ok) showToast(res.diagnostics[0]?.message ?? 'Invalid .tui.json', 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <header className="h-12 shrink-0 bg-chrome border-b border-hair px-3 flex items-center justify-between gap-4 select-none">
      {/* Left: Brand mark + crisp title/subtitle matching reference */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0"
          title="tuicraft"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke="#111111" strokeWidth="1.5" />
            <line x1="6" y1="1.5" x2="6" y2="12.5" stroke="#111111" strokeWidth="1.3" />
            <line x1="6" y1="7" x2="12.5" y2="7" stroke="#111111" strokeWidth="1.3" />
          </svg>
        </div>

        <div className="flex flex-col min-w-0 leading-tight">
          <input
            type="text"
            aria-label="Project name"
            value={scene.name}
            onChange={(e) => setSceneName(e.target.value)}
            className="w-44 bg-transparent text-[13px] font-semibold text-ink tracking-[-0.01em] hover:bg-[#222] focus:bg-[#222] px-1 -mx-1 rounded focus:outline-none truncate"
          />
          <span className="text-[10.5px] text-muted px-0">tuicraft studio</span>
        </div>
      </div>

      {/* Center: clean device/size switcher + live dimensions */}
      <div className="hidden md:flex items-center gap-1">
        {PRESETS.map((p) => {
          const active = scene.width === p.w && scene.height === p.h;
          return (
            <button
              key={p.label}
              type="button"
              title={p.title}
              onClick={() => setTerminalSize(p.w, p.h)}
              className={`h-7 px-2 rounded-md text-[11px] font-mono tabular-nums transition-colors ${
                active ? 'bg-control text-ink' : 'text-muted hover:text-ink hover:bg-[#202020]'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Right: Undo/Redo, Grid, Search, Import, flat primary Export */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className="icon-btn"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14L4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
          </svg>
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
          className="icon-btn"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 14l5-5-5-5" />
            <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
          </svg>
        </button>

        <button
          type="button"
          onClick={toggleGrid}
          data-active={showGrid}
          title="Toggle cell grid"
          aria-label="Toggle cell grid"
          className="icon-btn"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Command palette (Ctrl+K)"
          aria-label="Open command palette"
          className="icon-btn"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </button>

        <div className="w-px h-4 bg-hair mx-1.5" />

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
          className="h-[30px] px-2.5 rounded-md text-[12px] font-medium text-muted hover:text-ink hover:bg-control transition-colors"
        >
          Import
        </button>
        <button type="button" onClick={handleExport} className="btn-primary">
          Export
        </button>
      </div>
    </header>
  );
};
