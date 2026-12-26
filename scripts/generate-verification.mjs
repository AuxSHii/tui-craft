import {
  createMinimalMonitorScene,
  createMinimalPlayerScene,
  createLogViewerScene,
  createNotesAppScene,
} from '../packages/core/dist/index.js';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const targetArg = process.argv[2] ?? 'player';
const scenes = {
  player: createMinimalPlayerScene(),
  monitor: createMinimalMonitorScene(),
  notes: createNotesAppScene(),
  logs: createLogViewerScene(),
};

const selected = scenes[targetArg];
if (!selected) {
  console.error(`Unknown blueprint "${targetArg}". Expected: ${Object.keys(scenes).join(', ')}`);
  process.exit(1);
}

const tmpDir = join(process.cwd(), 'verification', '.generated');
mkdirSync(tmpDir, { recursive: true });
const scenePath = join(tmpDir, `${targetArg}.tui.json`);
writeFileSync(scenePath, `${JSON.stringify(selected, null, 2)}\n`, 'utf8');

const cli = join(process.cwd(), 'packages', 'cli', 'dist', 'index.js');
execFileSync('node', [cli, 'build', scenePath, '--target', 'ratatui', '--out', 'verification/rust-check/src/ui_generated.rs'], {
  stdio: 'inherit',
});
execFileSync('node', [cli, 'build', scenePath, '--target', 'bubbletea', '--out', 'verification/go-check/ui_generated.go'], {
  stdio: 'inherit',
});
