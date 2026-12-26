import { SCENE_VERSION, type TuiScene } from '@tuicraft/core';

export function createDefaultScene(): TuiScene {
  return {
    version: SCENE_VERSION,
    name: 'Midnight Radio',
    description: 'Retro-modern terminal audio deck & telemetry layout',
    width: 92,
    height: 28,
    theme: 'gruvbox-dark',
    state: {
      activeTab: { type: 'number', mock: 0, description: 'Current view tab index' },
      cpuPercent: { type: 'number', mock: 64, description: 'CPU load percentage' },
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
                subtitle: 'Half-Block & Braille typography lands in Phase 3',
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
