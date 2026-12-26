import { SCENE_VERSION, type TuiScene } from '@tuicraft/core';

export type PresetId = 'blank' | 'midnight-radio' | 'system-monitor';

export interface PresetOption {
  id: PresetId;
  name: string;
  description: string;
  create: () => TuiScene;
}

export function createBlankScene(): TuiScene {
  return {
    version: SCENE_VERSION,
    name: 'Untitled',
    description: 'Blank starter canvas',
    width: 80,
    height: 24,
    theme: 'tokyo-night',
    state: {},
    keybindings: [{ key: 'q', action: 'Quit', description: 'Exit application' }],
    animations: [],
    root: {
      id: 'canvas-root',
      type: 'widget',
      kind: 'block',
      title: 'Canvas',
      titleAlign: 'left',
      border: 'rounded',
      fg: '#f2dace',
      borderColor: '#aa5e7a',
      focusable: false,
      props: {
        content: 'Pick a tool on the left, then click anywhere here to place it.',
      },
    },
    modals: [],
  };
}

export function createMidnightRadioScene(): TuiScene {
  return {
    version: SCENE_VERSION,
    name: 'Midnight Radio',
    description: 'Retro-modern terminal audio deck & telemetry layout',
    width: 92,
    height: 28,
    theme: 'gruvbox-dark',
    state: {
      activeTab: { type: 'number', mock: 0, description: 'Current view tab index' },
      progressPct: { type: 'number', mock: 42, description: 'Track playback progress' },
      spectrum: {
        type: 'number[]',
        mock: [16, 32, 58, 74, 62, 48, 86, 94, 70, 52, 66, 80, 56, 40, 62, 76, 44, 30, 52, 68],
      },
      tracks: {
        type: 'string[]',
        mock: [
          '01  Poolside Dusk          03:42',
          '02  Box-Drawing Blues      04:18',
          '03  Signal Orange Drift    02:55',
          '04  Constraint Waltz       05:09',
          '05  Zero Backend Lullaby   03:27',
        ],
      },
      statusText: { type: 'string', mock: 'PLAYING 98 BPM' },
      showHelp: { type: 'boolean', mock: false, description: 'Help modal visibility' },
    },
    keybindings: [
      { key: 'Space', action: 'TogglePlay', description: 'Play or pause track' },
      { key: 'j', action: 'NextTrack', description: 'Move down playlist' },
      { key: 'k', action: 'PrevTrack', description: 'Move up playlist' },
      { key: '?', action: 'ToggleHelp', description: 'Show keybindings', targetModalId: 'modal-help' },
      { key: 'q', action: 'Quit', description: 'Exit application' },
    ],
    animations: [
      {
        id: 'anim-pulse',
        name: 'Deck Spinner',
        fps: 8,
        frames: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'],
      },
    ],
    root: {
      id: 'root',
      type: 'split',
      direction: 'vertical',
      constraints: [
        { kind: 'length', value: 3 },
        { kind: 'fill', weight: 1 },
        { kind: 'length', value: 3 },
        { kind: 'length', value: 1 },
      ],
      children: [
        {
          id: 'tabs-header',
          type: 'widget',
          kind: 'tabs',
          title: 'tuicraft fm',
          titleAlign: 'left',
          border: 'rounded',
          focusable: true,
          bind: 'activeTab',
          props: {
            tabs: ['Now Playing', 'Library', 'Visualizer', 'Output'],
          },
        },
        {
          id: 'main-cols',
          type: 'split',
          direction: 'horizontal',
          constraints: [
            { kind: 'percentage', value: 46 },
            { kind: 'fill', weight: 1 },
          ],
          children: [
            {
              id: 'art-stage',
              type: 'widget',
              kind: 'raster_art',
              title: 'Cover Art',
              titleAlign: 'left',
              border: 'rounded',
              fg: '#f26430',
              focusable: false,
              props: {
                source: 'text',
                renderMode: 'braille',
                text: 'tuicraft',
                fontFamily: 'Pacifico',
                fontWeight: 700,
                italic: false,
                fgColor: '#f2dace',
                gradientEndColor: '#aa5e7a',
                threshold: 110,
                gridWidth: 0,
                gridHeight: 0,
                cells: [],
              },
            },
            {
              id: 'right-stack',
              type: 'split',
              direction: 'vertical',
              constraints: [
                { kind: 'fill', weight: 2 },
                { kind: 'fill', weight: 1 },
              ],
              children: [
                {
                  id: 'queue-list',
                  type: 'widget',
                  kind: 'list',
                  title: 'Queue',
                  titleAlign: 'left',
                  border: 'rounded',
                  focusable: true,
                  bind: 'tracks',
                  props: {
                    selectedIndex: 0,
                    highlightSymbol: '▸ ',
                  },
                },
                {
                  id: 'spectrum-pane',
                  type: 'widget',
                  kind: 'sparkline',
                  title: 'Spectrum',
                  titleAlign: 'left',
                  border: 'rounded',
                  fg: '#fabd2f',
                  focusable: false,
                  bind: 'spectrum',
                  props: {
                    maxValue: 100,
                  },
                },
              ],
            },
          ],
        },
        {
          id: 'progress-gauge',
          type: 'widget',
          kind: 'gauge',
          title: 'Playback',
          titleAlign: 'left',
          border: 'rounded',
          fg: '#f26430',
          focusable: false,
          bind: 'progressPct',
          props: {
            label: 'Signal Orange Drift — 01:48 / 04:18',
            showPercentage: true,
          },
        },
        {
          id: 'status-bar',
          type: 'widget',
          kind: 'statusbar',
          title: '',
          titleAlign: 'left',
          border: 'none',
          focusable: false,
          bind: 'statusText',
          props: {
            hints: [
              { key: 'Space', label: 'Play' },
              { key: 'j/k', label: 'Queue' },
              { key: '?', label: 'Help' },
              { key: 'q', label: 'Quit' },
            ],
          },
        },
      ],
    },
    modals: [
      {
        id: 'modal-help',
        name: 'Help Dialog',
        widthPercent: 48,
        heightPercent: 44,
        anchor: 'center',
        dimBackdrop: true,
        visibleBind: 'showHelp',
        root: {
          id: 'help-content',
          type: 'widget',
          kind: 'text',
          title: 'Keybindings',
          titleAlign: 'center',
          border: 'double',
          focusable: false,
          padding: { top: 1, right: 2, bottom: 1, left: 2 },
          props: {
            content: 'Space    Play or pause\nj / k    Select track\nTab      Cycle focus\n?        Toggle help\nq        Quit deck',
            align: 'left',
          },
        },
      },
    ],
  };
}

export function createSystemMonitorScene(): TuiScene {
  return {
    version: SCENE_VERSION,
    name: 'System Monitor',
    description: 'CPU, memory, sparklines, and status bar',
    width: 92,
    height: 28,
    theme: 'tokyo-night',
    state: {
      cpuPct: { type: 'number', mock: 64 },
      memPct: { type: 'number', mock: 48 },
      cpuHist: { type: 'number[]', mock: [22, 34, 48, 42, 66, 72, 58, 64, 70, 54, 49, 64] },
      procs: {
        type: 'string[]',
        mock: [
          '1420  rust-analyzer   28.4%  1.2G',
          ' 891  node vite       12.1%  410M',
          '3104  dockerd          6.8%  320M',
          ' 772  postgres         4.2%  280M',
        ],
      },
      mode: { type: 'string', mock: 'LIVE 2Hz' },
    },
    keybindings: [{ key: 'q', action: 'Quit', description: 'Exit monitor' }],
    animations: [],
    root: {
      id: 'sm-root',
      type: 'split',
      direction: 'vertical',
      constraints: [
        { kind: 'length', value: 6 },
        { kind: 'fill', weight: 1 },
        { kind: 'length', value: 1 },
      ],
      children: [
        {
          id: 'sm-top',
          type: 'split',
          direction: 'horizontal',
          constraints: [
            { kind: 'percentage', value: 50 },
            { kind: 'fill', weight: 1 },
          ],
          children: [
            {
              id: 'sm-gauges',
              type: 'split',
              direction: 'vertical',
              constraints: [
                { kind: 'fill', weight: 1 },
                { kind: 'fill', weight: 1 },
              ],
              children: [
                {
                  id: 'sm-cpu',
                  type: 'widget',
                  kind: 'gauge',
                  title: 'CPU',
                  titleAlign: 'left',
                  border: 'rounded',
                  fg: '#7aa2f7',
                  focusable: false,
                  bind: 'cpuPct',
                  props: { label: '8 cores' },
                },
                {
                  id: 'sm-mem',
                  type: 'widget',
                  kind: 'gauge',
                  title: 'Memory',
                  titleAlign: 'left',
                  border: 'rounded',
                  fg: '#5ce1c6',
                  focusable: false,
                  bind: 'memPct',
                  props: { label: '15 / 32 GB' },
                },
              ],
            },
            {
              id: 'sm-spark',
              type: 'widget',
              kind: 'sparkline',
              title: 'CPU History',
              titleAlign: 'left',
              border: 'rounded',
              fg: '#bb9af7',
              focusable: false,
              bind: 'cpuHist',
              props: { maxValue: 100 },
            },
          ],
        },
        {
          id: 'sm-procs',
          type: 'widget',
          kind: 'list',
          title: 'Processes',
          titleAlign: 'left',
          border: 'rounded',
          focusable: true,
          bind: 'procs',
          props: { selectedIndex: 0, highlightSymbol: '▸ ' },
        },
        {
          id: 'sm-status',
          type: 'widget',
          kind: 'statusbar',
          title: '',
          titleAlign: 'left',
          border: 'none',
          focusable: false,
          bind: 'mode',
          props: {
            hints: [
              { key: 'j/k', label: 'Select' },
              { key: 'q', label: 'Quit' },
            ],
          },
        },
      ],
    },
    modals: [],
  };
}

export const PRESET_OPTIONS: PresetOption[] = [
  {
    id: 'blank',
    name: 'Blank Canvas',
    description: 'Start fresh with a single open frame',
    create: createBlankScene,
  },
  {
    id: 'midnight-radio',
    name: 'Midnight Radio',
    description: 'Audio deck with art banner, queue & spectrum',
    create: createMidnightRadioScene,
  },
  {
    id: 'system-monitor',
    name: 'System Monitor',
    description: 'CPU/memory gauges, history & processes',
    create: createSystemMonitorScene,
  },
];

export function createDefaultScene(): TuiScene {
  return createBlankScene();
}
