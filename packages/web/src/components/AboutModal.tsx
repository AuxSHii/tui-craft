import React from 'react';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

const REPO_URL = 'https://github.com/AuxSHii/tui-craft';

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="About tuicraft"
        onMouseDown={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-2xl bg-[#120f12] border border-[#3a2631] shadow-[0_28px_90px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close about dialog"
          className="absolute top-3.5 right-3.5 w-7 h-7 rounded-md text-blush hover:text-cream hover:bg-[#24181f] text-lg flex items-center justify-center transition-colors"
        >
          ×
        </button>

        <div className="px-7 py-7 space-y-5">
          <h2 className="text-center text-[26px] font-semibold tracking-tight text-blush">
            about
          </h2>

          <div className="space-y-4 text-[13.5px] leading-relaxed text-[#e6cec6]">
            <p>
              tuiCraft is a visual canvas for designing Terminal UIs — and compiling them into clean
              Rust or Go
            </p>
            <p>
              you can compile the ui you design to either go or rust , i will add other languages
              soon
            </p>
          </div>

          <div className="pt-1 flex items-center gap-2 text-[13px] text-[#e6cec6] flex-wrap">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="#d49a9a"
              stroke="#aa5e7a"
              strokeWidth="1.5"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0"
            >
              <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9L12 2.5z" />
            </svg>
            <span>the repo :</span>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[12px] text-blush hover:text-cream underline underline-offset-4 decoration-rose/60 hover:decoration-blush transition-colors break-all"
            >
              {REPO_URL}
            </a>
          </div>

          <div className="pt-3 border-t border-hair flex items-center gap-1.5 text-[12.5px] text-rose">
            <span>made with</span>
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="#aa5e7a"
              aria-hidden="true"
              className="shrink-0"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <span>by ashi</span>
          </div>
        </div>
      </div>
    </div>
  );
};
