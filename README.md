# tuicraft

Visual Terminal UI (TUI) Studio & Multi-Target Layout Compiler — **Excalidraw for Terminal UIs**.

Design minimalist, poster-grade terminal interfaces directly on a freeform character grid, preview them in a built-in Terminal Test Lab, and compile them deterministically into isolated **Rust (`ratatui`)** and **Go (`bubbletea`)** modules without ever touching your handwritten app code.

## Highlights

- **Freeform Character-Grid Studio (`packages/web`)** — Pure dark void, floating toolbar, direct click-to-place, drag-to-move, 4-corner resize handles, inline double-click text editing, layer z-order, undo/redo, and zero backend servers.
- **Modular TUI Elements** — Box frames, horizontal/vertical lines, Text, **Banner / Hero Wordmarks**, Player Sliders (`dot`, `line`, `bar`, `shade`, `segmented`, `[=>]`, `EQ`), Lists (`arrow`, `bar`, `dot`, `numbered`), Tables (`lined`, `striped`, `compact`), Tabs (`underline`, `pill`, `bracket`, `slash`), Search Inputs (`prompt`, `slash`, `pill`, `cursor`), Badges (`solid`, `outline`, `dot`, `bracket`, `arrow`), Status Bars (`powerline`, `chips`, `vim`, `minimal`), Sparklines (`blocks`, `thin`, `braille`, `dots`), and PNG/SVG Image Art.
- **Authentic Typography & TrueColor Palette** —
  - **12 offline FIGlet ASCII fonts** (`NV Script`, `Georgia Serif`, `Roman Editorial`, `Fraktur Gothic`, `Handwritten Script`, `Italic Cursive`, `Bell Serif`, `Slant`, `ANSI Shadow`, `Doom`, `Standard`, `Small`) that scale smoothly inside their frame when resized.
  - **Unicode box-line & block headers** (`Line`, `Double`, `Solid`, `Shadow`, `Spaced`, `// Tag`, `Rule`, `Framed`).
  - **Braille (`⣿`) & Half-Block (`▀`)** supersampled raster engine with horizontal 2-color gradients.
  - **18 curated TrueColor swatches + custom `#RRGGBB` picker** for foreground, fill, and canvas background.
- **Terminal Test Lab (`Test`)** — Draggable corner resize + `60×20` / `80×24` / `120×36` / `200×50` presets, live `Tab` / `j` / `k` / `h` / `l` keyboard navigation, `TrueColor` / `256-color` / `16-color` / `ASCII` degradation, and `Normal` / `Empty` / `Overflow` stress testing.
- **Animation Strip (`Animate`)** — Frame-by-frame ASCII/Braille sprite editor with presets (`Spinner`, `Wave`, `Pulse`, `Blinker`), FPS control, and static frame array export to both Rust and Go.
- **4 Starter Blueprints** — `Minimal Player`, `System Monitor`, `Notes Workspace`, `Log Viewer`, plus `New blank canvas`.
- **Portable & Offline-First** — `.tui.json` import/export, `lz-string` URL-hash sharing, File System Access API local folder sync (`Ctrl+S`), and downloadable **Runnable Starter ZIPs** (`jszip`).

## Architecture

```text
.tui.json (versioned Zod IR)
        │
        ▼
  @tuicraft/core     (zero React/DOM: IR, 4-pass constraint solver, CellBuffer, widgets, codegen)
     ├── @tuicraft/web   (Vite + React + HTML5 Canvas Studio)
     └── @tuicraft/cli   (tuicraft build / --watch)
        │
        ├── ui_generated.rs  (Rust / ratatui: UiState, UiAction, render_ui)
        └── ui_generated.go  (Go / bubbletea: UiState, UiAction, RenderUI)
```

## Quickstart

```bash
npm install
npm run build
npm test
npm --workspace @tuicraft/web run dev
```

Open `http://localhost:5173`. Press `?` anytime for the full keyboard shortcut reference.

## CLI Usage

```bash
# Compile to Rust (ratatui)
node packages/cli/dist/index.js build layout.tui.json --target ratatui --out src/ui_generated.rs

# Compile to Go (bubbletea) with watch mode
node packages/cli/dist/index.js build layout.tui.json --target bubbletea --out ui_generated.go --watch
```

## Verification Pipeline

Generate and compile-verify all 4 starter blueprints against `verification/go-check` and `verification/rust-check`:

```bash
node scripts/generate-verification.mjs player
(cd verification/go-check && go vet ./... && go build .)
(cd verification/rust-check && cargo check)
```

GitHub Actions (`.github/workflows/verify.yml`) runs typechecks, Vitest unit tests, workspace builds, and compiles all 4 blueprints for both Go and Rust on every push to `main`.

## Workspace Layout

```text
packages/
  core/          Pure TypeScript engine (IR, constraint solver, CellBuffer, widgets, codegen)
  web/           Minimal dark Excalidraw-style visual studio
  cli/           Node CLI compiler (build + --watch)
verification/
  go-check/      Go compile verification harness
  rust-check/    Rust / ratatui compile verification harness
scripts/
  generate-verification.mjs
```
