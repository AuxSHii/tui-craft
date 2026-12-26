import React, { useEffect } from 'react';
import { CanvasViewport } from './components/CanvasViewport';
import { CommandPalette } from './components/CommandPalette';
import { LeftPane } from './components/LeftPane';
import { TopBar } from './components/TopBar';
import { useSceneStore } from './store/sceneStore';

export const App: React.FC = () => {
  const activeTool = useSceneStore((s) => s.activeTool);
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const activeModalId = useSceneStore((s) => s.activeModalId);
  const commandPaletteOpen = useSceneStore((s) => s.commandPaletteOpen);
  const toast = useSceneStore((s) => s.toast);

  const setActiveTool = useSceneStore((s) => s.setActiveTool);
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
    const timer = window.setTimeout(clearToast, 2600);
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

      if (e.key === 'Escape') {
        if (activeTool !== 'select') setActiveTool('select');
        else if (activeModalId) toggleModalPreview(null);
        else selectNode(null);
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setActiveTool('text');
      } else if (e.key === 'h' || e.key === 'H') {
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
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    activeTool,
    selectedNodeId,
    activeModalId,
    commandPaletteOpen,
    setActiveTool,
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
    <div className="h-screen w-screen bg-void flex flex-col overflow-hidden text-cream">
      <TopBar />
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <LeftPane />
        <CanvasViewport />
      </div>
      <CommandPalette />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-lg border text-[12px] font-medium ${
            toast.tone === 'error'
              ? 'bg-[#36111e] border-rose text-cream'
              : 'bg-pane border-rose/50 text-cream'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default App;
