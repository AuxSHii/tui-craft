import { FreeformSceneSchema, type FreeformScene } from '@tuicraft/core';
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

const HASH_PREFIX = '#scene=';

export function encodeSceneToHashUrl(scene: FreeformScene): string {
  const compressed = compressToEncodedURIComponent(JSON.stringify(scene));
  const base = window.location.href.split('#')[0] ?? window.location.origin;
  return `${base}${HASH_PREFIX}${compressed}`;
}

export function decodeSceneFromHash(): FreeformScene | null {
  const hash = window.location.hash;
  if (!hash.startsWith(HASH_PREFIX)) return null;
  try {
    const raw = decompressFromEncodedURIComponent(hash.slice(HASH_PREFIX.length));
    if (!raw) return null;
    const parsed = FreeformSceneSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
