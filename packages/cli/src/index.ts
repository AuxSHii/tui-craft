#!/usr/bin/env node
import { FreeformSceneSchema, generateCode, type CodegenTargetId } from '@tuicraft/core';
import { mkdirSync, readFileSync, watch, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

interface ParsedArgs {
  command: string;
  input?: string;
  target: CodegenTargetId;
  out?: string;
  watchMode: boolean;
}

function printHelp(): void {
  console.log(`tuicraft — compile .tui.json layouts to Rust (ratatui) or Go (bubbletea)

Usage:
  tuicraft build <file.tui.json> --target <ratatui|bubbletea> --out <path> [--watch]

Options:
  --target, -t   Codegen backend: ratatui | bubbletea (default: ratatui)
  --out, -o      Output file path (default: ui_generated.rs / ui_generated.go)
  --watch, -w    Watch input file and recompile on save
  --help, -h     Show help
`);
}

function parseArgs(argv: string[]): ParsedArgs | null {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    return null;
  }

  const command = args[0] ?? '';
  let input: string | undefined;
  let target: CodegenTargetId = 'ratatui';
  let out: string | undefined;
  let watchMode = false;

  for (let i = 1; i < args.length; i++) {
    const token = args[i]!;
    if (token === '--target' || token === '-t') {
      const val = args[++i];
      if (val !== 'ratatui' && val !== 'bubbletea') {
        throw new Error(`Invalid target "${val ?? ''}". Expected "ratatui" or "bubbletea".`);
      }
      target = val;
    } else if (token === '--out' || token === '-o') {
      out = args[++i];
    } else if (token === '--watch' || token === '-w') {
      watchMode = true;
    } else if (!token.startsWith('-') && !input) {
      input = token;
    }
  }

  return { command, input, target, out, watchMode };
}

function compileOnce(inputPath: string, target: CodegenTargetId, outPath: string): void {
  const raw = readFileSync(inputPath, 'utf8');
  const json: unknown = JSON.parse(raw);
  const parsed = FreeformSceneSchema.safeParse(json);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.') || '$'}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid scene file:\n${issues}`);
  }

  const output = generateCode(parsed.data, target);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, output.moduleCode, 'utf8');
  console.log(`[tuicraft] built ${target} -> ${outPath} (${output.moduleCode.split('\n').length} lines)`);
}

function main(): void {
  let parsed: ParsedArgs | null;
  try {
    parsed = parseArgs(process.argv);
  } catch (err) {
    console.error(`[tuicraft] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  if (!parsed) {
    printHelp();
    process.exit(0);
  }

  if (parsed.command !== 'build' || !parsed.input) {
    console.error('[tuicraft] Expected: tuicraft build <file.tui.json> [--target ...] [--out ...] [--watch]');
    process.exit(1);
  }

  const inputPath = resolve(parsed.input);
  const defaultOut = parsed.target === 'ratatui' ? 'ui_generated.rs' : 'ui_generated.go';
  const outPath = resolve(parsed.out ?? defaultOut);

  try {
    compileOnce(inputPath, parsed.target, outPath);
  } catch (err) {
    console.error(`[tuicraft] ${err instanceof Error ? err.message : String(err)}`);
    if (!parsed.watchMode) process.exit(1);
  }

  if (parsed.watchMode) {
    console.log(`[tuicraft] watching ${inputPath} ... (Ctrl+C to stop)`);
    let timer: ReturnType<typeof setTimeout> | null = null;
    watch(inputPath, () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          compileOnce(inputPath, parsed.target, outPath);
        } catch (err) {
          console.error(`[tuicraft] ${err instanceof Error ? err.message : String(err)}`);
        }
      }, 120);
    });
  }
}

main();
