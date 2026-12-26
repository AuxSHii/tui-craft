import { generateCode, slugifyAppName, type CodegenTargetId } from '@tuicraft/core';
import JSZip from 'jszip';
import React, { useMemo, useState } from 'react';
import { useFreeformStore } from '../store/freeformStore';

interface CodeDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const CodeDrawer: React.FC<CodeDrawerProps> = ({ open, onClose }) => {
  const scene = useFreeformStore((s) => s.scene);
  const setToast = useFreeformStore((s) => s.setToast);

  const [target, setTarget] = useState<CodegenTargetId>('ratatui');
  const [copied, setCopied] = useState(false);

  const output = useMemo(() => generateCode(scene, target), [scene, target]);

  if (!open) return null;

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(output.moduleCode);
      setCopied(true);
      setToast(`Copied ${output.moduleFileName}`);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setToast('Clipboard blocked by browser');
    }
  };

  const handleDownloadModule = (): void => {
    const blob = new Blob([output.moduleCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = output.moduleFileName;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Downloaded ${output.moduleFileName}`);
  };

  const handleDownloadZip = async (): Promise<void> => {
    const zip = new JSZip();
    const slug = slugifyAppName(scene.name);
    for (const file of output.starterFiles) {
      zip.file(file.path, file.content);
    }
    zip.file(`${slug}.tui.json`, `${JSON.stringify(scene, null, 2)}\n`);
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-${target}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Downloaded ${slug}-${target}.zip`);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-label="Generated source code"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-[#120f12] border-l border-[#31212a] flex flex-col shadow-[-20px_0_60px_rgba(0,0,0,0.75)]"
      >
        {/* Header */}
        <div className="h-14 px-4 border-b border-hair flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-active={target === 'ratatui'}
              onClick={() => setTarget('ratatui')}
              className="prop-btn px-3 text-[12px]"
            >
              Rust / ratatui
            </button>
            <button
              type="button"
              data-active={target === 'bubbletea'}
              onClick={() => setTarget('bubbletea')}
              className="prop-btn px-3 text-[12px]"
            >
              Go / bubbletea
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close code drawer"
            className="w-8 h-8 rounded-lg text-blush hover:text-cream hover:bg-[#24181f] flex items-center justify-center text-lg"
          >
            ×
          </button>
        </div>

        {/* File meta + actions */}
        <div className="px-4 py-2.5 border-b border-hair flex flex-wrap items-center justify-between gap-2 bg-[#0d0a0c]">
          <span className="font-mono text-[11.5px] text-blush">
            {output.moduleFileName}
            <span className="text-[#785e64] ml-2">
              {output.moduleCode.split('\n').length} lines
            </span>
          </span>

          <div className="flex items-center gap-1.5">
            <button type="button" onClick={handleCopy} className="prop-btn px-3">
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button type="button" onClick={handleDownloadModule} className="prop-btn px-3">
              Download module
            </button>
            <button
              type="button"
              onClick={handleDownloadZip}
              className="h-7 px-3 rounded-lg bg-wine hover:bg-[#931351] border border-rose/70 text-[11.5px] font-medium text-cream transition-colors"
            >
              Starter ZIP
            </button>
          </div>
        </div>

        {/* Code view */}
        <pre className="flex-1 overflow-auto p-4 m-0 bg-[#090708] text-[#e9d5cf] font-mono text-[12px] leading-relaxed select-text">
          <code>{output.moduleCode}</code>
        </pre>
      </aside>
    </div>
  );
};
