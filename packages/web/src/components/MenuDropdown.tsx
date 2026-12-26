import React, { useRef, useState } from 'react';
import { connectLocalFolder, getConnectedFolderName, writeSceneToConnectedFolder } from '../store/folderSync';
import { useFreeformStore } from '../store/freeformStore';
import { encodeSceneToHashUrl } from '../store/shareLink';

const SIZES = [
  { label: '60×20', w: 60, h: 20 },
  { label: '80×24', w: 80, h: 24 },
  { label: '88×28', w: 88, h: 28 },
  { label: '120×36', w: 120, h: 36 },
] as const;

interface MenuDropdownProps {
  onOpenCode: () => void;
  onOpenTest: () => void;
  onOpenAbout: () => void;
}

export const MenuDropdown: React.FC<MenuDropdownProps> = ({
  onOpenCode,
  onOpenTest,
  onOpenAbout,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [folderName, setFolderName] = useState<string | null>(getConnectedFolderName());

  const scene = useFreeformStore((s) => s.scene);
  const menuOpen = useFreeformStore((s) => s.menuOpen);
  const showGrid = useFreeformStore((s) => s.showGrid);

  const setMenuOpen = useFreeformStore((s) => s.setMenuOpen);
  const loadTemplate = useFreeformStore((s) => s.loadTemplate);
  const setCanvasSize = useFreeformStore((s) => s.setCanvasSize);
  const toggleGrid = useFreeformStore((s) => s.toggleGrid);
  const importJson = useFreeformStore((s) => s.importJson);
  const setToast = useFreeformStore((s) => s.setToast);

  const handleExport = (): void => {
    const json = `${JSON.stringify(scene, null, 2)}\n`;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = scene.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'layout';
    a.href = url;
    a.download = `${slug}.tui.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${slug}.tui.json`);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') importJson(reader.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept=".json,.tui.json,application/json"
        className="hidden"
        onChange={handleImport}
      />

      {/* Top-left menu trigger */}
      <button
        type="button"
        aria-label="Menu"
        onClick={() => setMenuOpen(!menuOpen)}
        className="float-panel fixed top-3.5 left-3.5 z-40 w-9 h-9 flex items-center justify-center text-blush hover:text-cream"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {/* Top-right Test, Code & Export buttons */}
      <div className="fixed top-3.5 right-3.5 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenTest}
          className="h-9 px-3.5 rounded-xl bg-[#161114] hover:bg-[#24181f] border border-[#36242e] text-[12.5px] font-medium text-cream shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-colors"
        >
          Test
        </button>
        <button
          type="button"
          onClick={onOpenCode}
          className="h-9 px-3.5 rounded-xl bg-[#161114] hover:bg-[#24181f] border border-[#36242e] text-[12.5px] font-medium text-cream shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-colors"
        >
          Code
        </button>
        <button
          type="button"
          onClick={handleExport}
          className="h-9 px-4 rounded-xl bg-wine hover:bg-[#931351] border border-rose/70 text-[12.5px] font-medium text-cream shadow-[0_8px_24px_rgba(0,0,0,0.55)] transition-colors"
        >
          Export
        </button>
      </div>

      {/* Dropdown menu */}
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
          <div className="float-panel fixed top-14 left-3.5 z-40 w-56 p-1.5 space-y-0.5 select-none">
            <button type="button" onClick={() => loadTemplate('blank')} className="menu-item">
              <span>New blank canvas</span>
            </button>
            <button type="button" onClick={() => loadTemplate('minimal-player')} className="menu-item">
              <span>Template: Minimal Player</span>
            </button>
            <button type="button" onClick={() => loadTemplate('minimal-monitor')} className="menu-item">
              <span>Template: System Monitor</span>
            </button>
            <button type="button" onClick={() => loadTemplate('notes-app')} className="menu-item">
              <span>Template: Notes Workspace</span>
            </button>
            <button type="button" onClick={() => loadTemplate('log-viewer')} className="menu-item">
              <span>Template: Log Viewer</span>
            </button>

            <div className="h-px bg-hair my-1" />

            <button
              type="button"
              onClick={async () => {
                const url = encodeSceneToHashUrl(scene);
                window.history.replaceState(null, '', url);
                try {
                  await navigator.clipboard.writeText(url);
                  setToast('Share link copied to clipboard');
                } catch {
                  setToast('Updated share URL in address bar');
                }
                setMenuOpen(false);
              }}
              className="menu-item"
            >
              <span>Share link</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await connectLocalFolder();
                if (res.ok && res.name) {
                  setFolderName(res.name);
                  await writeSceneToConnectedFolder(scene);
                  setToast(`Synced to ${res.name} (Ctrl+S)`);
                } else if (res.error) {
                  setToast(res.error);
                }
                setMenuOpen(false);
              }}
              className="menu-item"
            >
              <span>{folderName ? `Sync: ${folderName}` : 'Connect local folder'}</span>
            </button>

            <div className="h-px bg-hair my-1" />

            <button type="button" onClick={() => fileRef.current?.click()} className="menu-item">
              <span>Import .tui.json</span>
            </button>
            <button type="button" onClick={handleExport} className="menu-item">
              <span>Export .tui.json</span>
            </button>

            <div className="h-px bg-hair my-1" />

            <button
              type="button"
              onClick={() => {
                toggleGrid();
                setMenuOpen(false);
              }}
              className="menu-item"
            >
              <span>Character grid</span>
              <span className="text-[10.5px] text-blush">{showGrid ? 'On' : 'Off'}</span>
            </button>

            <div className="px-2.5 pt-1.5 pb-1">
              <span className="text-[10px] text-[#8b6f73] block mb-1.5">Terminal size</span>
              <div className="grid grid-cols-2 gap-1">
                {SIZES.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    data-active={scene.width === s.w && scene.height === s.h}
                    onClick={() => {
                      setCanvasSize(s.w, s.h);
                      setMenuOpen(false);
                    }}
                    className="prop-btn font-mono text-[10px]"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-px bg-hair my-1" />

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenAbout();
              }}
              className="menu-item"
            >
              <span>About</span>
            </button>
          </div>
        </>
      )}
    </>
  );
};
