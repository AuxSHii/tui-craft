import type { Constraint, LayoutNode, WidgetKind } from '@tuicraft/core';
import React, { useMemo, useState } from 'react';
import { PRESET_OPTIONS } from '../store/defaultScene';
import { useSceneStore } from '../store/sceneStore';

interface ElementTile {
  kind: WidgetKind;
  name: string;
  group: 'elements' | 'text';
  preview: React.ReactNode;
}

const ELEMENT_TILES: ElementTile[] = [
  {
    kind: 'text',
    name: 'Text',
    group: 'text',
    preview: (
      <div className="flex flex-col items-start gap-1 w-full px-2">
        <span className="text-[11px] font-semibold text-ink">Aa Heading</span>
        <span className="h-1 w-10 rounded-full bg-white/25" />
        <span className="h-1 w-7 rounded-full bg-white/15" />
      </div>
    ),
  },
  {
    kind: 'raster_art',
    name: 'Banner Art',
    group: 'text',
    preview: (
      <div className="font-mono text-[10px] tracking-widest font-bold text-[#60a5fa]">
        ▀▄█▀▄
      </div>
    ),
  },
  {
    kind: 'block',
    name: 'Box',
    group: 'elements',
    preview: <div className="w-11 h-7 rounded border border-white/35" />,
  },
  {
    kind: 'list',
    name: 'List',
    group: 'elements',
    preview: (
      <div className="w-full px-2.5 flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-select" />
          <span className="h-1 flex-1 rounded bg-white/55" />
        </div>
        <div className="h-1 w-9 rounded bg-white/20" />
        <div className="h-1 w-11 rounded bg-white/20" />
      </div>
    ),
  },
  {
    kind: 'table',
    name: 'Table',
    group: 'elements',
    preview: (
      <div className="w-12 h-7 border border-white/25 rounded-sm grid grid-cols-3 grid-rows-3 overflow-hidden">
        <div className="bg-white/20 col-span-3" />
        <div className="border-t border-r border-white/15" />
        <div className="border-t border-r border-white/15" />
        <div className="border-t border-white/15" />
        <div className="border-t border-r border-white/15" />
        <div className="border-t border-r border-white/15" />
        <div className="border-t border-white/15" />
      </div>
    ),
  },
  {
    kind: 'gauge',
    name: 'Progress',
    group: 'elements',
    preview: (
      <div className="w-12 h-2.5 rounded-sm bg-white/10 overflow-hidden">
        <div className="w-8 h-full bg-select" />
      </div>
    ),
  },
  {
    kind: 'sparkline',
    name: 'Sparkline',
    group: 'elements',
    preview: (
      <div className="flex items-end gap-0.5 h-6">
        {[35, 65, 45, 90, 55, 75, 40].map((h, i) => (
          <span
            key={i}
            style={{ height: `${h}%` }}
            className="w-1.5 rounded-t-sm bg-[#a78bfa]"
          />
        ))}
      </div>
    ),
  },
  {
    kind: 'tabs',
    name: 'Tabs',
    group: 'elements',
    preview: (
      <div className="flex items-center gap-1">
        <span className="px-1.5 py-0.5 rounded-sm bg-select text-[8px] font-medium text-white">One</span>
        <span className="px-1 py-0.5 text-[8px] text-muted">Two</span>
        <span className="px-1 py-0.5 text-[8px] text-muted">Tri</span>
      </div>
    ),
  },
  {
    kind: 'statusbar',
    name: 'Status bar',
    group: 'elements',
    preview: (
      <div className="w-14 h-3 rounded-sm bg-white/10 flex items-center px-0.5 gap-1">
        <span className="w-3.5 h-2 rounded-sm bg-select" />
        <span className="h-1 flex-1 rounded bg-white/25" />
      </div>
    ),
  },
];

function fmtConstraint(c: Constraint): string {
  if (c.kind === 'length') return `${c.value}c`;
  if (c.kind === 'percentage') return `${c.value}%`;
  if (c.kind === 'min') return `≥${c.value}`;
  if (c.kind === 'max') return `≤${c.value}`;
  return c.weight === 1 ? 'fill' : `f${c.weight}`;
}

interface LayerRowProps {
  node: LayoutNode;
  depth: number;
  constraint?: Constraint;
}

const LayerRow: React.FC<LayerRowProps> = ({ node, depth, constraint }) => {
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const selectNode = useSceneStore((s) => s.selectNode);
  const toggleModalPreview = useSceneStore((s) => s.toggleModalPreview);

  const selected = selectedNodeId === node.id;
  const indent = 10 + depth * 12;

  if (node.type === 'split') {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            toggleModalPreview(null);
            selectNode(node.id);
          }}
          style={{ paddingLeft: indent }}
          className={`w-full pr-3 h-7 flex items-center justify-between text-[12px] transition-colors ${
            selected ? 'bg-select/20 text-ink' : 'text-muted hover:text-ink hover:bg-[#1f1f1f]'
          }`}
        >
          <span className="truncate font-medium">
            {node.direction === 'horizontal' ? 'Columns' : 'Rows'}
          </span>
          {constraint && <span className="font-mono text-[10px] opacity-75">{fmtConstraint(constraint)}</span>}
        </button>
        {node.children.map((child, idx) => (
          <LayerRow
            key={child.id}
            node={child}
            depth={depth + 1}
            constraint={node.constraints[idx]}
          />
        ))}
      </>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        toggleModalPreview(null);
        selectNode(node.id);
      }}
      style={{ paddingLeft: indent }}
      className={`w-full pr-3 h-7 flex items-center justify-between text-[12px] transition-colors ${
        selected ? 'bg-select/20 text-ink' : 'text-[#cfcfcf] hover:text-ink hover:bg-[#1f1f1f]'
      }`}
    >
      <span className="truncate">{node.title || node.kind}</span>
      <span className="font-mono text-[10px] text-muted ml-2">
        {constraint ? fmtConstraint(constraint) : node.kind}
      </span>
    </button>
  );
};

export const LibraryPanel: React.FC = () => {
  const [query, setQuery] = useState('');

  const scene = useSceneStore((s) => s.scene);
  const libraryTab = useSceneStore((s) => s.libraryTab);
  const railMode = useSceneStore((s) => s.railMode);
  const selectedNodeId = useSceneStore((s) => s.selectedNodeId);
  const activeModalId = useSceneStore((s) => s.activeModalId);

  const setLibraryTab = useSceneStore((s) => s.setLibraryTab);
  const setDraggingKind = useSceneStore((s) => s.setDraggingKind);
  const insertWidget = useSceneStore((s) => s.insertWidget);
  const loadPreset = useSceneStore((s) => s.loadPreset);
  const addModal = useSceneStore((s) => s.addModal);
  const toggleModalPreview = useSceneStore((s) => s.toggleModalPreview);

  const visibleTiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ELEMENT_TILES.filter((t) => {
      if (railMode === 'text' && t.group !== 'text') return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.kind.toLowerCase().includes(q);
    });
  }, [query, railMode]);

  const handleClickAdd = (kind: WidgetKind): void => {
    const target = selectedNodeId ?? scene.root.id;
    insertWidget(target, kind, 'bottom');
  };

  return (
    <aside className="w-[236px] shrink-0 bg-chrome border-r border-hair flex flex-col overflow-hidden select-none">
      {/* Flat underlined tabs — matching Framer / Swiftsite */}
      <div className="h-10 border-b border-hair grid grid-cols-2">
        <button
          type="button"
          onClick={() => setLibraryTab('insert')}
          className={`text-[12px] font-medium border-b-2 transition-colors ${
            libraryTab === 'insert'
              ? 'border-ink text-ink'
              : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          Insert
        </button>
        <button
          type="button"
          onClick={() => setLibraryTab('layers')}
          className={`text-[12px] font-medium border-b-2 transition-colors ${
            libraryTab === 'layers'
              ? 'border-ink text-ink'
              : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          Layers
        </button>
      </div>

      {libraryTab === 'layers' ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto py-1.5">
            <LayerRow node={scene.root} depth={0} />
          </div>
          <div className="border-t border-hair p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-muted">Overlays</span>
              <button
                type="button"
                onClick={addModal}
                className="text-[11px] font-medium text-select hover:underline"
              >
                + Add
              </button>
            </div>
            {scene.modals.length === 0 ? (
              <p className="text-[11px] text-muted">None yet.</p>
            ) : (
              <div className="space-y-1">
                {scene.modals.map((m) => {
                  const open = activeModalId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleModalPreview(m.id)}
                      className={`w-full h-7 px-2.5 rounded-md flex items-center justify-between text-[12px] transition-colors ${
                        open ? 'bg-select/20 text-ink' : 'bg-control text-muted hover:text-ink'
                      }`}
                    >
                      <span className="truncate">{m.name}</span>
                      <span className="text-[10px]">{open ? 'Visible' : 'Hidden'}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {railMode === 'overlays' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[12px] font-semibold text-ink">Modal overlays</h2>
                <button
                  type="button"
                  onClick={addModal}
                  className="text-[11px] font-medium text-select hover:underline"
                >
                  + New
                </button>
              </div>
              <p className="text-[11px] text-muted leading-relaxed">
                Add floating dialogs rendered over the layout.
              </p>
              <div className="space-y-1.5">
                {scene.modals.map((m) => {
                  const open = activeModalId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleModalPreview(m.id)}
                      className={`w-full px-3 py-2 rounded-lg flex items-center justify-between text-[12px] transition-colors ${
                        open ? 'bg-select/20 text-ink' : 'bg-control text-[#d4d4d4] hover:bg-controlHi'
                      }`}
                    >
                      <span>{m.name}</span>
                      <span className="text-[10px] text-muted">{open ? 'Shown' : 'Show'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="studio-input w-full"
              />

              {railMode !== 'templates' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-medium text-ink">
                      {railMode === 'text' ? 'Typography & Art' : 'Components'}
                    </h2>
                    <span className="text-[10px] text-muted">Drag or click</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {visibleTiles.map((tile) => (
                      <button
                        key={tile.kind}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('application/tuicraft-widget', tile.kind);
                          e.dataTransfer.effectAllowed = 'copy';
                          setDraggingKind(tile.kind);
                        }}
                        onDragEnd={() => setDraggingKind(null)}
                        onClick={() => handleClickAdd(tile.kind)}
                        className="group flex flex-col gap-1.5 text-left cursor-grab active:cursor-grabbing"
                      >
                        <div className="h-14 w-full rounded-lg bg-[#202020] group-hover:bg-[#2a2a2a] border border-[#2f2f2f] group-hover:border-[#474747] flex items-center justify-center transition-colors">
                          {tile.preview}
                        </div>
                        <span className="text-[11px] text-[#c7c7c7] group-hover:text-ink px-0.5 truncate">
                          {tile.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Starter Templates */}
              <div className="space-y-2 pt-2 border-t border-hair">
                <h2 className="text-[11px] font-medium text-ink">Templates</h2>
                <div className="space-y-1.5">
                  {PRESET_OPTIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => loadPreset(p.id)}
                      className="w-full p-2.5 rounded-lg bg-[#202020] hover:bg-[#2a2a2a] border border-[#2f2f2f] hover:border-[#444] text-left transition-colors"
                    >
                      <div className="text-[12px] font-medium text-ink">{p.name}</div>
                      <div className="text-[10.5px] text-muted mt-0.5 leading-snug">
                        {p.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </aside>
  );
};
