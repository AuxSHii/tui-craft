import React from 'react';
import { PRESET_OPTIONS, type PresetId } from '../store/defaultScene';
import { useSceneStore } from '../store/sceneStore';

export const TopBar: React.FC = () => {
  const scene = useSceneStore((s) => s.scene);
  const canUndo = useSceneStore((s) => s.past.length > 0);
  const canRedo = useSceneStore((s) => s.future.length > 0);

  const setSceneName = useSceneStore((s) => s.setSceneName);
  const loadPreset = useSceneStore((s) => s.loadPreset);
  const undo = useSceneStore((s) => s.undo);
  const redo = useSceneStore((s) => s.redo);
  const setCommandPaletteOpen = useSceneStore((s) => s.setCommandPaletteOpen);

  return (
    <header className="h-11 shrink-0 px-2 flex items-center justify-between gap-4 select-none">
      {/* Left: refined wordmark + unclipped editable scene name */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="shrink-0"
            aria-hidden="true"
          >
            <rect x="1.5" y="1.5" width="13" height="13" rx="3.2" stroke="#f26430" strokeWidth="1.6" />
            <line x1="6.5" y1="1.5" x2="6.5" y2="14.5" stroke="#f5f4f0" strokeWidth="1.25" />
            <line x1="6.5" y1="8.5" x2="14.5" y2="8.5" stroke="#f5f4f0" strokeWidth="1.25" />
          </svg>
          <span className="font-display font-semibold text-[15px] tracking-[-0.025em] text-ink">
            tuicraft
          </span>
        </div>

        <span className="text-white/15 text-sm font-light">/</span>

        <input
          type="text"
          aria-label="Scene name"
          value={scene.name}
          onChange={(e) => setSceneName(e.target.value)}
          className="h-7 w-44 px-1.5 bg-transparent hover:bg-white/[0.05] focus:bg-white/[0.07] rounded-md text-[13px] font-medium text-ink/90 focus:text-ink tracking-[-0.01em] focus:outline-none transition-colors"
        />
      </div>

      {/* Right: quiet borderless controls (no chunky boxes!) */}
      <div className="flex items-center gap-1 shrink-0">
        <label className="sr-only" htmlFor="template-select">
          Load template
        </label>
        <select
          id="template-select"
          value=""
          onChange={(e) => {
            if (e.target.value) loadPreset(e.target.value as PresetId);
          }}
          className="h-7 px-2 bg-transparent hover:bg-white/[0.06] rounded-md text-[12px] font-medium text-muted hover:text-ink cursor-pointer focus:outline-none transition-colors"
        >
          <option value="" disabled className="bg-[#18181b] text-ink">
            Templates
          </option>
          {PRESET_OPTIONS.map((p) => (
            <option key={p.id} value={p.id} className="bg-[#18181b] text-ink">
              {p.name}
            </option>
          ))}
        </select>

        <span className="w-px h-3.5 bg-white/10 mx-1.5" />

        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="ghost-btn h-7 px-2 text-[12px]"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="ghost-btn h-7 px-2 text-[12px]"
        >
          Redo
        </button>

        <span className="w-px h-3.5 bg-white/10 mx-1.5" />

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Command palette (Ctrl+K)"
          className="ghost-btn h-7 px-2 text-[12px]"
        >
          <span>Search</span>
          <span className="keycap">⌘K</span>
        </button>
      </div>
    </header>
  );
};
