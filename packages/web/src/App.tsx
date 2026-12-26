import React, { useEffect } from 'react';
import { CanvasViewport } from './components/CanvasViewport';
import { CommandPalette } from './components/CommandPalette';
import { IconRail } from './components/IconRail';
import { InspectorPanel } from './components/InspectorPanel';
import { LibraryPanel } from './components/LibraryPanel';
import { TopBar } from './components/TopBar';
import { useSceneStore } from './store/sceneStore';

export const App: React.FC = () => {
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const activeModalId = useSceneStore((s) => s.activeModalId);
  const commandPaletteOpen = useSceneStore((s) => s.commandPaletteOpen);
  const toast = useSceneStore((s) => s.toast);

  const splitNode = useSceneStore((s) => s.splitNode);
  const deleteNode = useSceneStore((s) => s.deleteNode);
  const nudgeSelectedConstraint = useSceneStore((s) => s.nudgeSelectedConstraint);
  const undo = useSceneStore((s) => s.undo);
  const redo = useSceneStore((s) => s.redo);
  const setCommandPaletteOpen = useSceneStore((s) => s.setCommandPaletteOpen);
  const toggleModalPreview = useSceneStore((s) => s.toggleModalPreview);
  const selectNode = useSceneStore((s) => s.selectNode);
  const clearToast = useSceneStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(clearToast, 2800);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }

      if (commandPaletteOpen || isEditing) return;

      if (e.key === 'h' || e.key === 'H') {
        if (selectedNodeId) {
          e.preventDefault();
          splitNode(selectedNodeId, 'horizontal');
        }
      } else if (e.key === 'v' || e.key === 'V') {
        if (selectedNodeId) {
          e.preventDefault();
          splitNode(selectedNodeId, 'vertical');
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNodeId) {
          e.preventDefault();
          deleteNode(selectedNodeId);
        }
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        nudgeSelectedConstraint(e.shiftKey ? 5 : 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        nudgeSelectedConstraint(e.shiftKey ? -5 : -1);
      } else if (e.key === 'Escape') {
        if (activeModalId) toggleModalPreview(null);
        else selectNode(null);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    selectedNodeId,
    activeModalId,
    commandPaletteOpen,
    splitNode,
    deleteNode,
    nudgeSelectedConstraint,
    undo,
    redo,
    setCommandPaletteOpen,
    toggleModalPreview,
    selectNode,
  ]);

  return (
    <div className="h-screen w-screen bg-chrome flex flex-col overflow-hidden text-ink">
      <TopBar />
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <IconRail />
        <LibraryPanel />
        <CanvasViewport />
        <InspectorPanel />
      </div>
      <CommandPalette />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-md border text-[12px] font-medium ${
            toast.tone === 'error'
              ? 'bg-[#2a1919] border-[#663131] text-[#fca5a5]'
              : 'bg-[#222222] border-[#383838] text-ink'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default App;
