import { serializeScene } from '@tuicraft/core';
import React, { useRef } from 'react';
import { useSceneStore } from '../store/sceneStore';

const SIZE_PRESETS = [
  { label: '60×20', w: 60, h: 20 },
  { label: '80×24', w: 80, h: 24 },
  { label: '92×28', w: 92, h: 28 },
  { label: '120×36', w: 120, h: 36 },
] as const;

export const TopBar: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scene = useSceneStore((s) => s.scene);
  const canUndo = useSceneStore((s) => s.past.length > 0);
  const canRedo = useSceneStore((s) => s.future.length > 0);

  const setSceneName = useSceneStore((s) => s.setSceneName);
  const setTerminalSize = useSceneStore((s) => s.setTerminalSize);
  const undo = useSceneStore((s) => s.undo);
  const redo = useSceneStore((s) => s.redo);
  const setCommandPaletteOpen = useSceneStore((s) => s.setCommandPaletteOpen);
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

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>): void => {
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

  return (
    <header className="h-12 shrink-0 bg-panel border border-frame rounded-2xl px-3 flex items-center justify-between gap-3">
      {/* Brand mark & editable scene name */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 pr-3 border-r border-frame">
          <div className="w-6 h-6 rounded-md bg-control border border-[#454545] shadow-[1px_1px_0_#000] flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <rect x="1" y="1" width="12" height="12" rx="2" stroke="#f26430" strokeWidth="1.5" />
              <line x1="6" y1="1" x2="6" y2="13" stroke="#efece6" strokeWidth="1.2" />
              <line x1="6" y1="7.5" x2="13" y2="7.5" stroke="#efece6" strokeWidth="1.2" />
            </svg>
          </div>
          <span className="font-bold text-[15px] tracking-tight text-ink">tuicraft</span>
        </div>

        <input
          type="text"
          aria-label="Scene name"
          value={scene.name}
          onChange={(e) => setSceneName(e.target.value)}
          className="h-7 w-40 sm:w-48 px-2.5 bg-transparent hover:bg-[#1e1e1e] focus:bg-[#121212] border border-transparent focus:border-signal rounded-md text-xs font-medium text-ink transition-colors truncate"
        />
      </div>

      {/* Terminal size preset switcher */}
      <div className="hidden md:flex items-center gap-1 bg-[#121212] border border-frame rounded-lg p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]">
        {SIZE_PRESETS.map((p) => {
          const active = scene.width === p.w && scene.height === p.h;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => setTerminalSize(p.w, p.h)}
              className={`h-6 px-2.5 rounded-md font-mono text-[11px] tabular-nums transition-all ${
                active
                  ? 'bg-control text-ink border border-[#454545] shadow-[1px_1px_0_#000]'
                  : 'text-muted border border-transparent hover:text-ink'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="tactile-btn h-7 px-2.5 text-xs"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="tactile-btn h-7 px-2.5 text-xs"
        >
          Redo
        </button>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Open command palette (Ctrl+K)"
          className="tactile-btn h-7 px-2.5 text-xs hidden sm:inline-flex"
        >
          <span className="text-muted">Commands</span>
          <span className="keycap">Ctrl+K</span>
        </button>

        <div className="w-px h-5 bg-frame mx-0.5" />

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.tui.json,application/json"
          className="hidden"
          onChange={handleImportFile}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="tactile-btn h-7 px-2.5 text-xs"
        >
          Import
        </button>
        <button
          type="button"
          onClick={handleExport}
          className="tactile-btn tactile-btn-signal h-7 px-3 text-xs"
        >
          Export
        </button>
      </div>
    </header>
  );
};
