import React from 'react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const GROUPS: Array<{ title: string; items: Array<[string, string]> }> = [
  {
    title: 'Tools',
    items: [
      ['V', 'Select, drag, resize'],
      ['T', 'Text (double-click to edit)'],
      ['A', 'Banner / FIGlet wordmark'],
      ['B', 'Box / border frame'],
      ['L', 'Horizontal / vertical line'],
      ['S', 'Progress / player slider'],
      ['M', 'List / menu'],
      ['G', 'Table'],
      ['K', 'Tabs'],
      ['F', 'Search input'],
      ['P', 'Badge / chip'],
      ['U', 'Status bar'],
      ['C', 'Sparkline chart'],
      ['I', 'Image art (PNG / SVG)'],
    ],
  },
  {
    title: 'Editing & Sync',
    items: [
      ['Arrows', 'Nudge 1 cell'],
      ['Shift+Arrows', 'Nudge 5 cols / 3 rows'],
      ['Ctrl+Z', 'Undo'],
      ['Ctrl+Y', 'Redo'],
      ['Ctrl+D', 'Duplicate selected'],
      ['Ctrl+S', 'Sync connected local folder'],
      ['Del / Bksp', 'Delete selected'],
      ['Esc', 'Return to Select / close modal'],
      ['?', 'Toggle this guide'],
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-label="Keyboard shortcuts"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-[#120f12] border border-[#3a2631] shadow-[0_28px_90px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-hair flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-cream">Keyboard shortcuts</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts guide"
            className="w-7 h-7 rounded-md text-blush hover:text-cream hover:bg-[#24181f] text-lg flex items-center justify-center"
          >
            ×
          </button>
        </div>

        <div className="p-5 grid sm:grid-cols-2 gap-6">
          {GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="text-[11px] font-medium text-blush">{group.title}</h3>
              <div className="space-y-1.5">
                {group.items.map(([key, desc]) => (
                  <div key={key} className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="text-[#d9c4c2]">{desc}</span>
                    <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#22171d] border border-[#3e2a35] text-cream shrink-0">
                      {key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
