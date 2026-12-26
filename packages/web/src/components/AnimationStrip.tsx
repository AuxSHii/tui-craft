import type { AnimationClip } from '@tuicraft/core';
import React, { useEffect, useState } from 'react';
import { useFreeformStore } from '../store/freeformStore';

const PRESETS: Record<string, string[]> = {
  Spinner: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'],
  Wave: ['▁▂▃▄', '▂▃▄▅', '▃▄▅▆', '▄▅▆▇', '▅▆▇█', '▆▇█▇', '▇█▇▆', '█▇▆▅'],
  Pulse: ['·', '•', '●', '•'],
  Blinker: ['[ █ ]', '[   ]'],
};

interface AnimationStripProps {
  open: boolean;
  onClose: () => void;
}

export const AnimationStrip: React.FC<AnimationStripProps> = ({ open, onClose }) => {
  const scene = useFreeformStore((s) => s.scene);
  const setAnimations = useFreeformStore((s) => s.setAnimations);

  const [playing, setPlaying] = useState(true);
  const [frameIdx, setFrameIdx] = useState(0);

  const clips: AnimationClip[] = scene.animations && scene.animations.length > 0
    ? scene.animations
    : [{ id: 'spinner', name: 'Spinner', fps: 8, frames: PRESETS['Spinner']! }];
  const clip = clips[0]!;

  useEffect(() => {
    if (!open || !playing || clip.frames.length === 0) return;
    const ms = Math.max(40, Math.round(1000 / Math.max(1, clip.fps)));
    const id = window.setInterval(() => {
      setFrameIdx((i) => (i + 1) % clip.frames.length);
    }, ms);
    return () => window.clearInterval(id);
  }, [open, playing, clip.fps, clip.frames.length]);

  if (!open) return null;

  const updateClip = (patch: Partial<AnimationClip>): void => {
    const next = [{ ...clip, ...patch }];
    setAnimations(next);
  };

  const safeIdx = Math.min(frameIdx, Math.max(0, clip.frames.length - 1));

  return (
    <section
      aria-label="Animation strip"
      className="float-panel fixed bottom-3.5 left-1/2 -translate-x-1/2 z-30 w-[min(760px,92vw)] p-3 flex flex-col gap-2.5 select-none"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="prop-btn px-2.5 bg-wine border-rose text-cream"
          >
            {playing ? 'Pause' : 'Play'}
          </button>
          <span className="font-mono text-[12px] text-cream min-w-[60px] text-center bg-[#090708] border border-hair rounded-md px-2 py-1">
            {clip.frames[safeIdx] ?? ''}
          </span>
          <select
            aria-label="Frames per second"
            value={clip.fps}
            onChange={(e) => updateClip({ fps: Number(e.target.value) })}
            className="prop-input font-mono text-[11px]"
          >
            {[2, 4, 6, 8, 12, 24].map((fps) => (
              <option key={fps} value={fps} className="bg-[#120f12]">
                {fps} FPS
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          {Object.entries(PRESETS).map(([name, frames]) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                updateClip({ name, frames: [...frames] });
                setFrameIdx(0);
              }}
              className="prop-btn px-2 text-[10.5px]"
            >
              {name}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close animation strip"
            className="w-7 h-7 rounded-md text-blush hover:text-cream hover:bg-[#24181f] text-base flex items-center justify-center"
          >
            ×
          </button>
        </div>
      </div>

      {/* Frames timeline */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {clip.frames.map((frame, idx) => (
          <button
            key={idx}
            type="button"
            data-active={idx === safeIdx}
            onClick={() => {
              setPlaying(false);
              setFrameIdx(idx);
            }}
            className="prop-btn shrink-0 px-2.5 h-8 font-mono text-[12px]"
          >
            {frame}
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            const next = [...clip.frames, clip.frames[safeIdx] ?? '•'];
            updateClip({ frames: next });
            setFrameIdx(next.length - 1);
          }}
          title="Duplicate frame"
          className="prop-btn shrink-0 px-2.5 h-8"
        >
          +
        </button>

        {clip.frames.length > 1 && (
          <button
            type="button"
            onClick={() => {
              const next = clip.frames.filter((_, i) => i !== safeIdx);
              updateClip({ frames: next });
              setFrameIdx(Math.max(0, safeIdx - 1));
            }}
            title="Delete current frame"
            className="prop-btn shrink-0 px-2.5 h-8 text-[#e5989b]"
          >
            −
          </button>
        )}

        <input
          type="text"
          aria-label="Edit current animation frame"
          value={clip.frames[safeIdx] ?? ''}
          onChange={(e) => {
            const next = [...clip.frames];
            next[safeIdx] = e.target.value;
            updateClip({ frames: next });
          }}
          className="prop-input ml-auto w-28 font-mono text-[11px] shrink-0"
          placeholder="Frame glyph"
        />
      </div>
    </section>
  );
};
