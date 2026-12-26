import React from 'react';
import { useSceneStore, type RailMode } from '../store/sceneStore';

const ITEMS: Array<{ id: RailMode; label: string; icon: React.ReactNode }> = [
  {
    id: 'elements',
    label: 'Elements',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    id: 'text',
    label: 'Text & Art',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M5 6h14M12 6v13M9 19h6" />
      </svg>
    ),
  },
  {
    id: 'templates',
    label: 'Templates',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 9v12" />
      </svg>
    ),
  },
  {
    id: 'overlays',
    label: 'Modals',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <rect x="7" y="9" width="10" height="6" rx="1" />
      </svg>
    ),
  },
];

export const IconRail: React.FC = () => {
  const railMode = useSceneStore((s) => s.railMode);
  const libraryTab = useSceneStore((s) => s.libraryTab);
  const setRailMode = useSceneStore((s) => s.setRailMode);
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const splitNode = useSceneStore((s) => s.splitNode);

  return (
    <nav
      aria-label="Tool rail"
      className="w-12 shrink-0 bg-chrome border-r border-hair py-3 flex flex-col items-center gap-2 select-none"
    >
      {/* Crisp contrast + button to add a new pane */}
      <button
        type="button"
        onClick={() => selectedNodeId && splitNode(selectedNodeId, 'horizontal')}
        disabled={!selectedNodeId}
        title="Add pane split (H)"
        aria-label="Add pane split"
        className="w-8 h-8 rounded-lg bg-ink text-[#111111] hover:bg-white flex items-center justify-center mb-1 transition-colors disabled:opacity-35"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      {ITEMS.map((item) => {
        const active = libraryTab === 'insert' && railMode === item.id;
        return (
          <button
            key={item.id}
            type="button"
            title={item.label}
            aria-label={item.label}
            onClick={() => setRailMode(item.id)}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
              active ? 'bg-control text-ink' : 'text-muted hover:text-ink hover:bg-[#1f1f1f]'
            }`}
          >
            {item.icon}
          </button>
        );
      })}
    </nav>
  );
};
