# tuicraft

**A visual canvas for designing Terminal UIs — and compiling them into clean Rust or Go.**

Think of it like Excalidraw, but snapped to a real terminal character grid. Drop text, borders, headers, sliders, lists, tables, sparklines, or images wherever you want on the screen, tweak colors and fonts directly, test how it behaves when resized or degraded to ASCII, and export dedicated UI code without overwriting your app logic.

No accounts. No backend. Runs completely locally in your browser and from your terminal.

<img width="1920" height="933" alt="mainimg" src="https://github.com/user-attachments/assets/d6a8b203-e0dc-4942-9f89-9748d8e4ce90" />


---

## Why build this?

Most terminal UIs are still built blind: tweak a layout constraint, compile, resize the window, notice something clipped, repeat. Visual builders usually make it worse by giving you a one-way export - the second you wire real logic into the generated file, you can never go back to the editor without losing your work.

`tuicraft` keeps the layout in a portable `.tui.json` file and compiles it into a single isolated module (`ui_generated.rs` or `ui_generated.go`). Your business logic stays in `main.rs` or `main.go`, so you can redesign the screen and re-export as many times as you want.

---

## What you can do with it

- **Design freely on a character grid** — Click any tool, place it anywhere, drag to move, grab any corner to resize, nudge cell-by-cell with arrow keys, double-click text to edit directly on the canvas, and undo/redo freely.
- **Play with real terminal typography** — Choose from 12 offline FIGlet character fonts (including *NV Script*, *Georgia Serif*, *Roman Editorial*, *Fraktur Gothic*, *Handwritten Script*, *Italic Cursive*, *Slant*, *ANSI Shadow*, and *Doom*) that rescale smoothly inside their box, crisp Unicode box-line headers, or supersampled Braille (`⣿`) and Half-Block (`▀`) banners with two-color gradients.

<img width="1920" height="920" alt="codeimg" src="https://github.com/user-attachments/assets/71eebeb2-d8a9-422d-869b-459ec8eeeab2" />

- **Drop in modular building blocks** — Frames, horizontal/vertical rules, text, hero banners, player/progress sliders (*dot*, *line*, *bar*, *shade*, *segmented*, `[=>]`, *EQ*), lists, tables, tabs, search inputs, badges/chips, status bars (*powerline*, *chips*, *vim*, *minimal*), sparklines, and PNG/SVG image art.
- **Pick any color** — 18 curated swatches plus a full TrueColor `#RRGGBB` picker for foreground ink, fills, and canvas background.
- **Test before writing code** — Open **Test** to resize the terminal live (or snap to `60×20`, `80×24`, `120×36`, `200×50`), cycle focus with `Tab`, scroll lists and sliders with `j`/`k`/`h`/`l`, downgrade colors to `256`, `16`, or `ASCII`, and flip mock data between *Normal*, *Empty*, and *Overflow*.
- **Animate small sprites** — Open **Animate** to edit frame-by-frame ASCII/Braille spinners or waveforms, adjust FPS, preview live, and export them straight into your Rust or Go module as static arrays.
<img width="1919" height="939" alt="testingimg" src="https://github.com/user-attachments/assets/858573a8-805e-4d99-a3a7-0e0118474787" />

- **Start fast or blank** — Start from an empty frame or open one of four built-in templates: *Minimal Player*, *System Monitor*, *Notes Workspace*, and *Log Viewer*.
- **Share and sync** — Copy a compressed share link (stored entirely in the URL hash), download a drop-in module or a complete runnable starter ZIP, or connect a local project folder (Chrome/Edge) so `Ctrl+S` writes `layout.tui.json`, `ui_generated.rs`, and `ui_generated.go` straight to disk.

---

## Quickstart

Requires **Node.js 20+**.

```bash
git clone https://github.com/AuxSHii/tui-craft.git
cd tui-craft
npm install
npm run build
npm --workspace @tuicraft/web run dev
```

Open `http://localhost:5173`. Press `?` inside the editor anytime for the keyboard shortcuts sheet.

---

## Exporting to Rust & Go

Click **Code** in the top-right corner of the editor to switch between **Rust (`ratatui`)** and **Go (`bubbletea`)**:

- **Copy** or **Download module** for a drop-in `ui_generated.rs` / `ui_generated.go`
- **Starter ZIP** for a complete project (`Cargo.toml` + `src/main.rs` + `src/ui_generated.rs`, or `go.mod` + `main.go` + `ui_generated.go`) plus your `.tui.json` scene

Every generated module exposes the same three pieces:
- `UiState` — runtime state (selected index, active tab, slider value, search query, animation tick)
- `UiAction` — enum/constants for app actions
- `render_ui` / `RenderUI` — pure drawing function matching your canvas cell-for-cell

### CLI compiler

Compile `.tui.json` files from a terminal, Makefile, or watch loop:

```bash
# Rust (ratatui)
node packages/cli/dist/index.js build layout.tui.json --target ratatui --out src/ui_generated.rs

# Go (bubbletea), rebuilding automatically on save
node packages/cli/dist/index.js build layout.tui.json --target bubbletea --out ui_generated.go --watch
```

---

## Development & checks

```bash
npm run typecheck   # Builds @tuicraft/core, then checks core, cli, and web
npm test            # Runs Vitest suite in @tuicraft/core
npm run build       # Builds all workspaces
```

To compile-verify the generated Go and Rust files for any starter template:

```bash
node scripts/generate-verification.mjs player   # player | monitor | notes | logs
(cd verification/go-check && go vet ./... && go build .)
(cd verification/rust-check && cargo check)
```

GitHub Actions (`.github/workflows/verify.yml`) runs these checks across all four templates on every push to `main`.

### Project layout

```text
packages/
  core/          Pure TypeScript engine (schema, layout solver, CellBuffer, renderers, codegen)
  web/           Browser canvas studio (React, Vite, Tailwind, Zustand)
  cli/           Local compiler CLI (build + --watch)
verification/
  go-check/      Go compile harness
  rust-check/    Rust / ratatui compile harness
scripts/
  generate-verification.mjs
```
