import { serializeScene } from '@tuicraft/core';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PRESET_OPTIONS } from '../store/defaultScene';
import { useSceneStore } from '../store/sceneStore';
import { THEME_LIST } from '../store/themes';

interface CommandItem {
  id: string;
  label: string;
  shortcut?: string;
  group: string;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const open = useSceneStore((s) => s.commandPaletteOpen);
  const setOpen = useSceneStore((s) => s.setCommandPaletteOpen);
  const scene = useSceneStore((s) => s.scene);
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);

  const splitNode = useSceneStore((s) => s.splitNode);
  const deleteNode = useSceneStore((s) => s.deleteNode);
  const addModal = useSceneStore((s) => s.addModal);
  const toggleGrid = useSceneStore((s) => s.toggleGrid);
  const toggleRulers = useSceneStore((s) => s.toggleRulers);
  const setTheme = useSceneStore((s) => s.setTheme);
  const undo = useSceneStore((s) => s.undo);
  const redo = useSceneStore((s) => s.redo);
  const loadPreset = useSceneStore((s) => s.loadPreset);
  const showToast = useSceneStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [
      {
        id: 'split-h',
        label: 'Split selected pane horizontally',
        shortcut: 'H',
        group: 'Layout',
        run: () => selectedNodeId && splitNode(selectedNodeId, 'horizontal'),
      },
      {
        id: 'split-v',
        label: 'Split selected pane vertically',
        shortcut: 'V',
        group: 'Layout',
        run: () => selectedNodeId && splitNode(selectedNodeId, 'vertical'),
      },
      {
        id: 'add-modal',
        label: 'Add floating modal overlay',
        group: 'Layout',
        run: addModal,
      },
      {
        id: 'delete-node',
        label: 'Remove selected pane',
        shortcut: 'Del',
        group: 'Layout',
        run: () => selectedNodeId && deleteNode(selectedNodeId),
      },
      {
        id: 'toggle-grid',
        label: 'Toggle character grid overlay',
        group: 'View',
        run: toggleGrid,
      },
      {
        id: 'toggle-rulers',
        label: 'Toggle coordinate rulers',
        group: 'View',
        run: toggleRulers,
      },
      {
        id: 'undo',
        label: 'Undo last change',
        shortcut: 'Ctrl+Z',
        group: 'History',
        run: undo,
      },
      {
        id: 'redo',
        label: 'Redo change',
        shortcut: 'Ctrl+Y',
        group: 'History',
        run: redo,
      },
      {
        id: 'export-json',
        label: 'Export .tui.json scene',
        group: 'File',
        run: () => {
          const blob = new Blob([serializeScene(scene)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${scene.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'layout'}.tui.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast('Exported .tui.json');
        },
      },
    ];

    for (const preset of PRESET_OPTIONS) {
      items.push({
        id: `preset-${preset.id}`,
        label: `Load template: ${preset.name}`,
        group: 'Template',
        run: () => loadPreset(preset.id),
      });
    }

    for (const theme of THEME_LIST) {
      items.push({
        id: `theme-${theme.id}`,
        label: `Set theme to ${theme.name}`,
        group: 'Theme',
        run: () => setTheme(theme.id),
      });
    }

    return items;
  }, [selectedNodeId, splitNode, addModal, deleteNode, toggleGrid, toggleRulers, undo, redo, loadPreset, scene, setTheme, showToast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q),
    );
  }, [commands, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const runItem = (item: CommandItem | undefined): void => {
    if (!item) return;
    item.run();
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b0608]/70 flex items-start justify-center pt-[16vh] px-4"
      onMouseDown={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl bg-pane border border-rose/40 shadow-[0_24px_80px_rgba(0,0,0,0.75)] overflow-hidden"
      >
        <div className="border-b border-hair px-3.5 py-2.5 flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runItem(filtered[activeIdx]);
              }
            }}
            placeholder="Type a command..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          <span className="keycap">Esc</span>
        </div>

        <div className="max-h-72 overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-muted">No matching commands.</p>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => runItem(item)}
                  className={`w-full px-3 py-2 rounded-lg flex items-center justify-between text-xs transition-colors ${
                    active ? 'bg-wine text-cream' : 'text-blush hover:text-cream'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="text-[10px] font-mono text-muted w-12 text-left">
                      {item.group}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.shortcut && <span className="keycap">{item.shortcut}</span>}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
