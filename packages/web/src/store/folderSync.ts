import { generateCode, type FreeformScene } from '@tuicraft/core';

interface DirectoryHandleLike {
  name: string;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<{
    createWritable(): Promise<{
      write(data: string): Promise<void>;
      close(): Promise<void>;
    }>;
  }>;
}

type WindowWithPicker = Window & {
  showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandleLike>;
};

let connectedDir: DirectoryHandleLike | null = null;

export function supportsLocalFolderSync(): boolean {
  return typeof (window as WindowWithPicker).showDirectoryPicker === 'function';
}

export function getConnectedFolderName(): string | null {
  return connectedDir?.name ?? null;
}

export async function connectLocalFolder(): Promise<{ ok: boolean; name?: string; error?: string }> {
  const picker = (window as WindowWithPicker).showDirectoryPicker;
  if (!picker) {
    return { ok: false, error: 'Folder sync requires Chrome or Edge (File System Access API).' };
  }
  try {
    connectedDir = await picker({ mode: 'readwrite' });
    return { ok: true, name: connectedDir.name };
  } catch {
    return { ok: false, error: 'Folder selection canceled.' };
  }
}

export async function writeSceneToConnectedFolder(scene: FreeformScene): Promise<boolean> {
  if (!connectedDir) return false;
  const writes: Array<[string, string]> = [
    ['layout.tui.json', `${JSON.stringify(scene, null, 2)}\n`],
    ['ui_generated.rs', generateCode(scene, 'ratatui').moduleCode],
    ['ui_generated.go', generateCode(scene, 'bubbletea').moduleCode],
  ];
  for (const [name, content] of writes) {
    const fileHandle = await connectedDir.getFileHandle(name, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }
  return true;
}
