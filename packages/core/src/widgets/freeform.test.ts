import { describe, expect, it } from 'vitest';
import {
  FreeformSceneSchema,
  createBlankFreeformScene,
  createMinimalMonitorScene,
  createMinimalPlayerScene,
} from '../ir/freeform.js';
import { renderMonolineBanner } from './bannerFont.js';
import { renderFreeformScene } from './freeformRenderer.js';

describe('freeform scene & monoline banner font', () => {
  it('validates blank, minimal player, and minimal monitor scenes', () => {
    expect(FreeformSceneSchema.safeParse(createBlankFreeformScene()).success).toBe(true);
    expect(FreeformSceneSchema.safeParse(createMinimalPlayerScene()).success).toBe(true);
    expect(FreeformSceneSchema.safeParse(createMinimalMonitorScene()).success).toBe(true);
  });

  it('generates 3-row geometric box-drawing wordmarks', () => {
    const rows = renderMonolineBanner('HI');
    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain('│ │');
    expect(rows[1]).toContain('├─┤');
  });

  it('renders the minimal player scene with banner, hints, track, and dot slider', () => {
    const buffer = renderFreeformScene(createMinimalPlayerScene());
    const text = buffer.toPlainString();
    expect(text).toContain('Search - s');
    expect(text).toContain('Evening Raga in D Minor');
    expect(text).toContain('●');
    expect(text).toContain('01:18/05:42');
  });
});
