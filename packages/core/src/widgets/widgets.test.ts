import { describe, expect, it } from 'vitest';
import { SCENE_VERSION, type TuiScene } from '../ir/schema.js';
import { THEME_LIST } from '../ir/themes.js';
import { renderSceneToBuffer, WIDGET_VARIANTS } from './index.js';

function makeShowcaseScene(): TuiScene {
  return {
    version: SCENE_VERSION,
    name: 'Showcase',
    width: 60,
    height: 18,
    theme: 'tokyo-night',
    state: {
      items: { type: 'string[]', mock: ['Alpha', 'Beta', 'Gamma'] },
      rows: { type: 'string[]', mock: ['api|up|12%', 'db|up|8%'] },
      pct: { type: 'number', mock: 50 },
      samples: { type: 'number[]', mock: [20, 50, 80, 100] },
      mode: { type: 'string', mock: 'LIVE' },
      showModal: { type: 'boolean', mock: false },
    },
    keybindings: [],
    animations: [{ id: 'spin', name: 'Spin', fps: 8, frames: ['⠋', '⠙', '⠹'] }],
    root: {
      id: 'root',
      type: 'split',
      direction: 'vertical',
      constraints: [
        { kind: 'length', value: 3 },
        { kind: 'length', value: 3 },
        { kind: 'fill', weight: 1 },
        { kind: 'length', value: 1 },
      ],
      children: [
        {
          id: 'tabs',
          type: 'widget',
          kind: 'tabs',
          title: '',
          titleAlign: 'left',
          border: 'rounded',
          focusable: true,
          props: { tabs: ['Home', 'Logs'], variant: 'bracket' },
        },
        {
          id: 'gauge',
          type: 'widget',
          kind: 'gauge',
          title: 'CPU',
          titleAlign: 'left',
          border: 'rounded',
          focusable: false,
          bind: 'pct',
          props: { label: 'Load', variant: 'segmented' },
        },
        {
          id: 'mid',
          type: 'split',
          direction: 'horizontal',
          constraints: [{ kind: 'percentage', value: 50 }, { kind: 'fill', weight: 1 }],
          children: [
            {
              id: 'list',
              type: 'widget',
              kind: 'list',
              title: 'Nav',
              titleAlign: 'left',
              border: 'single',
              focusable: true,
              bind: 'items',
              props: { variant: 'bar', selectedIndex: 1 },
            },
            {
              id: 'tbl',
              type: 'widget',
              kind: 'table',
              title: 'Services',
              titleAlign: 'left',
              border: 'single',
              focusable: true,
              bind: 'rows',
              props: { columns: ['Svc', 'State', 'CPU'], variant: 'lined' },
            },
          ],
        },
        {
          id: 'status',
          type: 'widget',
          kind: 'statusbar',
          title: '',
          titleAlign: 'left',
          border: 'none',
          focusable: false,
          bind: 'mode',
          props: { variant: 'vim', hints: [{ key: 'q', label: 'quit' }] },
        },
      ],
    },
    modals: [
      {
        id: 'modal-1',
        name: 'Info',
        widthPercent: 50,
        heightPercent: 40,
        anchor: 'center',
        dimBackdrop: true,
        visibleBind: 'showModal',
        root: {
          id: 'm-text',
          type: 'widget',
          kind: 'text',
          title: 'Modal',
          titleAlign: 'center',
          border: 'double',
          focusable: false,
          props: { content: 'Overlay Body', align: 'center' },
        },
      },
    ],
  };
}

describe('widgets/renderer & themes', () => {
  it('provides all 4 curated theme palettes and statusbar/gauge/tabs variants', () => {
    expect(THEME_LIST).toHaveLength(4);
    expect(WIDGET_VARIANTS.statusbar?.length).toBeGreaterThanOrEqual(4);
    expect(WIDGET_VARIANTS.gauge?.length).toBeGreaterThanOrEqual(4);
    expect(WIDGET_VARIANTS.tabs?.length).toBeGreaterThanOrEqual(4);
  });

  it('renders tabs, gauge, list, table, and statusbar variants cleanly', () => {
    const { buffer } = renderSceneToBuffer(makeShowcaseScene());
    const text = buffer.toPlainString();
    expect(text).toContain('[Home]');
    expect(text).toContain('Load');
    expect(text).toContain('50%');
    expect(text).toContain('▎');
    expect(text).toContain('Beta');
    expect(text).toContain('Svc');
    expect(text).toContain('api');
    expect(text).toContain('-- LIVE --');
    expect(text).toContain('q:quit');
  });

  it('renders baked raster_art cells and animation tick frames', () => {
    const scene: TuiScene = {
      version: SCENE_VERSION,
      name: 'Art',
      width: 20,
      height: 6,
      theme: 'catppuccin-mocha',
      state: {},
      keybindings: [],
      animations: [{ id: 'a1', name: 'Pulse', fps: 6, frames: ['AAA', 'BBB'] }],
      modals: [],
      root: {
        id: 'r',
        type: 'split',
        direction: 'horizontal',
        constraints: [{ kind: 'percentage', value: 50 }, { kind: 'fill', weight: 1 }],
        children: [
          {
            id: 'art',
            type: 'widget',
            kind: 'raster_art',
            title: '',
            titleAlign: 'left',
            border: 'none',
            focusable: false,
            props: {
              gridWidth: 2,
              gridHeight: 1,
              cells: [
                { char: '▀', fg: '#ff0000', bg: '#00ff00' },
                { char: '⣿', fg: '#0000ff' },
              ],
            },
          },
          {
            id: 'anim',
            type: 'widget',
            kind: 'animation',
            title: '',
            titleAlign: 'left',
            border: 'none',
            focusable: false,
            props: { clipId: 'a1' },
          },
        ],
      },
    };

    const tick0 = renderSceneToBuffer(scene, { animationTick: 0 }).buffer.toPlainString();
    expect(tick0).toContain('▀⣿');
    expect(tick0).toContain('AAA');

    const tick1 = renderSceneToBuffer(scene, { animationTick: 1 }).buffer.toPlainString();
    expect(tick1).toContain('BBB');
  });

  it('composes floating modals and applies empty/overflow stress and ascii mode', () => {
    const scene = makeShowcaseScene();
    const withModal = renderSceneToBuffer(scene, { activeModalId: 'modal-1' });
    expect(withModal.modalRect).not.toBeNull();
    expect(withModal.buffer.toPlainString()).toContain('Overlay Body');

    const empty = renderSceneToBuffer(scene, { stressMode: 'empty' }).buffer.toPlainString();
    expect(empty).toContain('(empty list)');
    expect(empty).toContain('(no rows)');

    const ascii = renderSceneToBuffer(scene, { colorMode: 'ascii' }).buffer.toPlainString();
    expect(ascii).not.toContain('╭');
    expect(ascii).toContain('+');
  });
});
