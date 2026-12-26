import React, { useEffect, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { AnimationStrip } from './components/AnimationStrip';
import { CodeDrawer } from './components/CodeDrawer';
import { FloatingInspector } from './components/FloatingInspector';
import { FloatingToolbar } from './components/FloatingToolbar';
import { FreeformCanvas } from './components/FreeformCanvas';
import { MenuDropdown } from './components/MenuDropdown';
import { ShortcutsModal } from './components/ShortcutsModal';
import { TerminalTestModal } from './components/TerminalTestModal';
import { getConnectedFolderName, writeSceneToConnectedFolder } from './store/folderSync';
import { useFreeformStore } from './store/freeformStore';
import { decodeSceneFromHash } from './store/shareLink';

export const App: React.FC = () => {
  const [codeOpen, setCodeOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [animOpen, setAnimOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const zoom = useFreeformStore((s) => s.zoom);
  const canUndo = useFreeformStore((s) => s.past.length > 0);
  const canRedo = useFreeformStore((s) => s.future.length > 0);
  const toast = useFreeformStore((s) => s.toast);

  const setTool = useFreeformStore((s) => s.setTool);
  const setZoom = useFreeformStore((s) => s.setZoom);
  const undo = useFreeformStore((s) => s.undo);
  const redo = useFreeformStore((s) => s.redo);
  const nudgeSelected = useFreeformStore((s) => s.nudgeSelected);
  const deleteSelected = useFreeformStore((s) => s.deleteSelected);
  const duplicateSelected = useFreeformStore((s) => s.duplicateSelected);
  const select = useFreeformStore((s) => s.select);
  const setToast = useFreeformStore((s) => s.setToast);

  useEffect(() => {
    const shared = decodeSceneFromHash();
    if (shared) {
      useFreeformStore.getState().importJson(JSON.stringify(shared));
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast, setToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      const editing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (getConnectedFolderName()) {
          void writeSceneToConnectedFolder(useFreeformStore.getState().scene).then((ok) => {
            if (ok) setToast(`Synced to ${getConnectedFolderName()}`);
          });
        } else {
          setToast('Use ≡ → Connect local folder to enable Ctrl+S sync');
        }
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
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if (editing) return;

      const k = e.key.toLowerCase();
      if (e.key === '?') {
        e.preventDefault();
        setHelpOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setHelpOpen(false);
        setAboutOpen(false);
        setTool('select');
        select(null);
      } else if (k === 'v') setTool('select');
      else if (k === 'b') setTool('box');
      else if (k === 'l') setTool('line');
      else if (k === 't') setTool('text');
      else if (k === 'a') setTool('banner');
      else if (k === 's') setTool('slider');
      else if (k === 'm') setTool('list');
      else if (k === 'g') setTool('table');
      else if (k === 'k') setTool('tabs');
      else if (k === 'f') setTool('input');
      else if (k === 'p') setTool('badge');
      else if (k === 'u') setTool('statusbar');
      else if (k === 'c') setTool('sparkline');
      else if (k === 'i') setTool('image');
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudgeSelected(e.shiftKey ? -5 : -1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudgeSelected(e.shiftKey ? 5 : 1, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        nudgeSelected(0, e.shiftKey ? -3 : -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        nudgeSelected(0, e.shiftKey ? 3 : 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setTool, undo, redo, deleteSelected, duplicateSelected, nudgeSelected, select]);

  return (
    <div className="h-screen w-screen bg-[#08080a] overflow-hidden relative text-cream">
      <FreeformCanvas />
      <MenuDropdown
        onOpenCode={() => setCodeOpen(true)}
        onOpenTest={() => setTestOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
      />
      <FloatingToolbar />
      <FloatingInspector />
      <AnimationStrip open={animOpen} onClose={() => setAnimOpen(false)} />
      <TerminalTestModal open={testOpen} onClose={() => setTestOpen(false)} />
      <CodeDrawer open={codeOpen} onClose={() => setCodeOpen(false)} />
      <ShortcutsModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />

      {/* Minimal bottom-right Animation & Shortcuts pills */}
      <div className="fixed bottom-3.5 right-3.5 z-30 flex items-center gap-2 select-none">
        {!animOpen && (
          <button
            type="button"
            onClick={() => setAnimOpen(true)}
            className="float-panel h-9 px-3.5 text-[12px] font-medium text-blush hover:text-cream"
          >
            Animate
          </button>
        )}
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          className="float-panel w-9 h-9 text-[13px] font-mono text-blush hover:text-cream flex items-center justify-center"
        >
          ?
        </button>
      </div>

      {/* Minimal bottom-left zoom & undo/redo strip (Excalidraw-inspired) */}
      <div className="fixed bottom-3.5 left-3.5 z-30 flex items-center gap-2 select-none">
        <div className="float-panel px-1 py-1 flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom(zoom - 0.1)}
            className="w-7 h-7 rounded-md text-blush hover:text-cream hover:bg-[#21181e] text-sm"
          >
            −
          </button>
          <span className="font-mono text-[11px] text-cream w-10 text-center tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom(zoom + 0.1)}
            className="w-7 h-7 rounded-md text-blush hover:text-cream hover:bg-[#21181e] text-sm"
          >
            +
          </button>
        </div>

        <div className="float-panel px-1 py-1 flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={undo}
            className="w-7 h-7 rounded-md text-blush hover:text-cream hover:bg-[#21181e] disabled:opacity-30 flex items-center justify-center"
          >
            ↶
          </button>
          <button
            type="button"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={redo}
            className="w-7 h-7 rounded-md text-blush hover:text-cream hover:bg-[#21181e] disabled:opacity-30 flex items-center justify-center"
          >
            ↷
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-lg bg-[#181015] border border-rose/50 text-[12px] text-cream shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
