import { describe, expect, it } from 'vitest';
import {
  RasterArtPropsSchema,
  SCENE_VERSION,
  WidgetKindSchema,
  parseSceneJson,
  serializeScene,
  validateScene,
  type TuiScene,
} from './index.js';

function makeBaseScene(): TuiScene {
  return {
    version: SCENE_VERSION,
    name: 'Poster Monitor',
    description: 'Sample v1 scene validating all core IR structures',
    width: 100,
    height: 30,
    theme: 'tokyo-night',
    state: {
      cpuPct: { type: 'number', mock: 62 },
      rows: { type: 'string[]', mock: ['1|rust|20%', '2|node|12%'] },
      showHelp: { type: 'boolean', mock: false },
      status: { type: 'string', mock: 'LIVE' },
      samples: { type: 'number[]', mock: [10, 40, 80, 55] },
    },
    keybindings: [
      { key: '?', action: 'ToggleHelp', description: 'Show keybindings', targetModalId: 'modal-help' },
      { key: 'q', action: 'Quit', description: 'Exit app' },
    ],
    animations: [
      { id: 'anim-spin', name: 'Spinner', fps: 8, frames: ['⠋', '⠙', '⠹', '⠸'] },
    ],
    root: {
      id: 'root',
      type: 'split',
      direction: 'vertical',
      constraints: [
        { kind: 'length', value: 6 },
        { kind: 'fill', weight: 1 },
        { kind: 'length', value: 1 },
      ],
      children: [
        {
          id: 'banner',
          type: 'widget',
          kind: 'raster_art',
          title: 'Banner',
          titleAlign: 'left',
          border: 'rounded',
          focusable: false,
          props: RasterArtPropsSchema.parse({
            source: 'text',
            renderMode: 'braille',
            text: 'tuicraft',
            fontFamily: 'Pacifico',
            fgColor: '#7aa2f7',
            gridWidth: 2,
            gridHeight: 1,
            cells: [
              { char: '⣿', fg: '#7aa2f7' },
              { char: '⣷', fg: '#bb9af7' },
            ],
          }),
        },
        {
          id: 'main-row',
          type: 'split',
          direction: 'horizontal',
          constraints: [
            { kind: 'percentage', value: 40 },
            { kind: 'fill', weight: 1 },
          ],
          children: [
            {
              id: 'cpu-gauge',
              type: 'widget',
              kind: 'gauge',
              title: 'CPU',
              titleAlign: 'left',
              border: 'rounded',
              focusable: false,
              bind: 'cpuPct',
              props: { label: 'Cores' },
            },
            {
              id: 'proc-table',
              type: 'widget',
              kind: 'table',
              title: 'Processes',
              titleAlign: 'left',
              border: 'rounded',
              focusable: true,
              bind: 'rows',
              props: {},
            },
          ],
        },
        {
          id: 'status-bar',
          type: 'widget',
          kind: 'statusbar',
          title: '',
          titleAlign: 'left',
          border: 'none',
          focusable: false,
          bind: 'status',
          props: {},
        },
      ],
    },
    modals: [
      {
        id: 'modal-help',
        name: 'Help Modal',
        widthPercent: 50,
        heightPercent: 40,
        anchor: 'center',
        dimBackdrop: true,
        visibleBind: 'showHelp',
        root: {
          id: 'help-text',
          type: 'widget',
          kind: 'text',
          title: 'Keybindings',
          titleAlign: 'center',
          border: 'double',
          focusable: false,
          props: { content: 'q quit' },
        },
      },
    ],
  };
}

describe('ir/schema validation', () => {
  it('supports all 10 required WidgetKind values', () => {
    expect(WidgetKindSchema.options).toEqual([
      'block',
      'text',
      'list',
      'table',
      'gauge',
      'sparkline',
      'tabs',
      'statusbar',
      'raster_art',
      'animation',
    ]);
  });

  it('validates and round-trips a full v1 TuiScene through JSON', () => {
    const scene = makeBaseScene();
    const res = validateScene(scene);
    expect(res.ok).toBe(true);
    expect(res.diagnostics).toEqual([]);

    const reparsed = parseSceneJson(serializeScene(scene));
    expect(reparsed.ok).toBe(true);
    if (reparsed.ok) {
      expect(reparsed.scene).toEqual(scene);
    }
  });

  it('rejects malformed JSON cleanly', () => {
    const res = parseSceneJson('{not valid json');
    expect(res.ok).toBe(false);
    expect(res.diagnostics[0]?.message).toContain('Invalid JSON');
  });

  it('catches mismatched split constraint/child counts', () => {
    const scene = makeBaseScene();
    if (scene.root.type === 'split') {
      scene.root.constraints.pop();
    }
    const res = validateScene(scene);
    expect(res.ok).toBe(false);
    expect(res.diagnostics.some((d) => d.message.includes('constraint(s)'))).toBe(true);
  });

  it('catches missing and mistyped state bindings and duplicate ids', () => {
    const scene = makeBaseScene();
    scene.modals[0]!.visibleBind = 'cpuPct'; // number instead of boolean
    scene.keybindings[0]!.targetModalId = 'missing-modal';
    if (scene.root.type === 'split') {
      const child = scene.root.children[0];
      if (child && child.type === 'widget') {
        child.id = 'status-bar'; // duplicate id
      }
      const row = scene.root.children[1];
      if (row && row.type === 'split' && row.children[0]?.type === 'widget') {
        row.children[0].bind = 'nope'; // missing state field
      }
    }

    const res = validateScene(scene);
    expect(res.ok).toBe(false);
    expect(res.diagnostics.some((d) => d.message.includes('Duplicate node id "status-bar"'))).toBe(true);
    expect(res.diagnostics.some((d) => d.message.includes('unknown state field "nope"'))).toBe(true);
    expect(res.diagnostics.some((d) => d.message.includes('expected boolean'))).toBe(true);
    expect(res.diagnostics.some((d) => d.message.includes('unknown modal "missing-modal"'))).toBe(true);
  });
});
