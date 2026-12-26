import type { FreeformScene } from '../ir/freeform.js';

export type CodegenTargetId = 'ratatui' | 'bubbletea';

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface CodegenOutput {
  target: CodegenTargetId;
  moduleFileName: string;
  moduleCode: string;
  starterFiles: GeneratedFile[];
}

export interface CodegenTarget {
  readonly id: CodegenTargetId;
  readonly label: string;
  readonly moduleFileName: string;
  generate(scene: FreeformScene): CodegenOutput;
}

export function slugifyAppName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'tuicraft-app';
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0]! + clean[0]!, 16);
    const g = Number.parseInt(clean[1]! + clean[1]!, 16);
    const b = Number.parseInt(clean[2]! + clean[2]!, 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return [242, 218, 206];
}
