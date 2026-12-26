import React from 'react';
import { useFreeformStore, type EditorTool } from '../store/freeformStore';

const TOOLS: Array<{ id: EditorTool; label: string; key: string; icon: React.ReactNode }> = [
  {
    id: 'select',
    label: 'Select & move',
    key: 'V',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M5 3l14 9-6 1.5L9.5 20 5 3z" />
      </svg>
    ),
  },
  {
    id: 'box',
    label: 'Box frame',
    key: 'B',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="5" width="16" height="14" rx="2.5" />
      </svg>
    ),
  },
  {
    id: 'line',
    label: 'Line rule',
    key: 'L',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <line x1="4" y1="12" x2="20" y2="12" />
      </svg>
    ),
  },
  {
    id: 'text',
    label: 'Text',
    key: 'T',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
        <path d="M5 6h14M12 6v13M9 19h6" />
      </svg>
    ),
  },
  {
    id: 'banner',
    label: 'Banner wordmark',
    key: 'A',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19L10.5 5h3L20 19M7 14h10" />
      </svg>
    ),
  },
  {
    id: 'slider',
    label: 'Progress slider',
    key: 'S',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <line x1="3" y1="12" x2="21" y2="12" />
        <circle cx="9" cy="12" r="2.8" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'list',
    label: 'List',
    key: 'M',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M8 7h12M8 12h12M8 17h12" />
        <circle cx="4" cy="7" r="1" fill="currentColor" />
        <circle cx="4" cy="12" r="1" fill="currentColor" />
        <circle cx="4" cy="17" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'table',
    label: 'Table',
    key: 'G',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 10h18M9 10v10" />
      </svg>
    ),
  },
  {
    id: 'tabs',
    label: 'Tabs',
    key: 'K',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M4 9h6l2 3h8v7H4z" />
      </svg>
    ),
  },
  {
    id: 'input',
    label: 'Search input',
    key: 'F',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <rect x="3" y="7" width="18" height="10" rx="2" />
        <path d="M7 12h4" />
      </svg>
    ),
  },
  {
    id: 'badge',
    label: 'Badge / chip',
    key: 'P',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="8" width="16" height="8" rx="4" />
        <circle cx="9" cy="12" r="1.4" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'statusbar',
    label: 'Status bar',
    key: 'U',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <rect x="3" y="15" width="18" height="4" rx="1" />
        <path d="M3 15h6v4H3z" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'sparkline',
    label: 'Sparkline',
    key: 'C',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M5 18v-5M10 18v-10M15 18v-7M20 18v-12" />
      </svg>
    ),
  },
  {
    id: 'image',
    label: 'Image art',
    key: 'I',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9" r="1.5" />
        <path d="M21 15l-5-5L5 20" />
      </svg>
    ),
  },
];

export const FloatingToolbar: React.FC = () => {
  const tool = useFreeformStore((s) => s.tool);
  const setTool = useFreeformStore((s) => s.setTool);

  return (
    <div
      role="toolbar"
      aria-label="Drawing tools"
      className="float-panel fixed top-3.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-1 flex items-center gap-0.5 select-none"
    >
      {TOOLS.map((item) => (
        <button
          key={item.id}
          type="button"
          data-active={tool === item.id}
          title={`${item.label} (${item.key})`}
          aria-label={item.label}
          onClick={() => setTool(item.id)}
          className="tb-btn"
        >
          {item.icon}
        </button>
      ))}
    </div>
  );
};
