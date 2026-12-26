import { z } from 'zod';

export const SCENE_VERSION = 1 as const;

export const ThemeIdSchema = z.enum([
  'tokyo-night',
  'catppuccin-mocha',
  'gruvbox-dark',
  'monochrome-amber',
]);
export type ThemeId = z.infer<typeof ThemeIdSchema>;

export const BorderStyleSchema = z.enum(['none', 'single', 'rounded', 'double', 'ascii']);
export type BorderStyle = z.infer<typeof BorderStyleSchema>;

export const AlignmentSchema = z.enum(['left', 'center', 'right']);
export type Alignment = z.infer<typeof AlignmentSchema>;

export const SplitDirectionSchema = z.enum(['horizontal', 'vertical']);
export type SplitDirection = z.infer<typeof SplitDirectionSchema>;

export const ConstraintSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('length'),
    value: z.number().int().min(0),
  }),
  z.object({
    kind: z.literal('percentage'),
    value: z.number().min(0).max(100),
  }),
  z.object({
    kind: z.literal('min'),
    value: z.number().int().min(0),
  }),
  z.object({
    kind: z.literal('max'),
    value: z.number().int().min(0),
  }),
  z.object({
    kind: z.literal('fill'),
    weight: z.number().int().min(1).default(1),
  }),
]);
export type Constraint = z.infer<typeof ConstraintSchema>;

export const StateFieldTypeSchema = z.enum([
  'string',
  'number',
  'boolean',
  'string[]',
  'number[]',
]);
export type StateFieldType = z.infer<typeof StateFieldTypeSchema>;

export const StateFieldSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('string'),
    mock: z.string(),
    description: z.string().optional(),
  }),
  z.object({
    type: z.literal('number'),
    mock: z.number(),
    description: z.string().optional(),
  }),
  z.object({
    type: z.literal('boolean'),
    mock: z.boolean(),
    description: z.string().optional(),
  }),
  z.object({
    type: z.literal('string[]'),
    mock: z.array(z.string()),
    description: z.string().optional(),
  }),
  z.object({
    type: z.literal('number[]'),
    mock: z.array(z.number()),
    description: z.string().optional(),
  }),
]);
export type StateField = z.infer<typeof StateFieldSchema>;

export const WidgetKindSchema = z.enum([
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
export type WidgetKind = z.infer<typeof WidgetKindSchema>;

export const RasterCellSchema = z.object({
  char: z.string().min(1).max(2),
  fg: z.string().min(1),
  bg: z.string().min(1).optional(),
});
export type RasterCell = z.infer<typeof RasterCellSchema>;

export const RasterArtPropsSchema = z.object({
  source: z.enum(['text', 'image']).default('text'),
  renderMode: z.enum(['half_block', 'braille']).default('half_block'),
  text: z.string().default('tuicraft'),
  fontFamily: z.string().default('Pacifico'),
  fontWeight: z.number().int().min(100).max(900).default(700),
  italic: z.boolean().default(false),
  fgColor: z.string().default('#7aa2f7'),
  gradientEndColor: z.string().optional(),
  bgColor: z.string().optional(),
  imageDataUrl: z.string().optional(),
  threshold: z.number().min(0).max(255).default(128),
  gridWidth: z.number().int().min(0).default(0),
  gridHeight: z.number().int().min(0).default(0),
  cells: z.array(RasterCellSchema).default([]),
});
export type RasterArtProps = z.infer<typeof RasterArtPropsSchema>;

export const TableColumnSchema = z.object({
  header: z.string(),
  width: ConstraintSchema,
  align: AlignmentSchema.default('left'),
});
export type TableColumn = z.infer<typeof TableColumnSchema>;

export const StatusHintSchema = z.object({
  key: z.string(),
  label: z.string(),
});
export type StatusHint = z.infer<typeof StatusHintSchema>;

export const PaddingSchema = z.object({
  top: z.number().int().min(0).default(0),
  right: z.number().int().min(0).default(0),
  bottom: z.number().int().min(0).default(0),
  left: z.number().int().min(0).default(0),
});
export type Padding = z.infer<typeof PaddingSchema>;

export const WidgetPropsSchema = z.record(z.string(), z.unknown());
export type WidgetProps = Record<string, unknown>;

export const WidgetNodeSchema = z.object({
  id: z.string().min(1),
  type: z.literal('widget'),
  kind: WidgetKindSchema,
  title: z.string().default(''),
  titleAlign: AlignmentSchema.default('left'),
  border: BorderStyleSchema.default('rounded'),
  fg: z.string().optional(),
  bg: z.string().optional(),
  borderColor: z.string().optional(),
  bold: z.boolean().optional(),
  padding: PaddingSchema.optional(),
  focusable: z.boolean().default(false),
  bind: z.string().optional(),
  props: WidgetPropsSchema.default({}),
});
export type WidgetNode = z.infer<typeof WidgetNodeSchema>;

export interface SplitNode {
  id: string;
  type: 'split';
  direction: SplitDirection;
  gap?: number;
  constraints: Constraint[];
  children: LayoutNode[];
}

export type LayoutNode = WidgetNode | SplitNode;

export const SplitNodeSchema: z.ZodType<SplitNode, z.ZodTypeDef, unknown> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    type: z.literal('split'),
    direction: SplitDirectionSchema,
    gap: z.number().int().min(0).optional(),
    constraints: z.array(ConstraintSchema).min(1),
    children: z.array(LayoutNodeSchema).min(1),
  }),
);

export const LayoutNodeSchema: z.ZodType<LayoutNode, z.ZodTypeDef, unknown> = z.lazy(() =>
  z.union([WidgetNodeSchema, SplitNodeSchema]),
);

export const ModalAnchorSchema = z.enum(['center', 'top', 'bottom']);
export type ModalAnchor = z.infer<typeof ModalAnchorSchema>;

export const ModalLayerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  widthPercent: z.number().min(10).max(100),
  heightPercent: z.number().min(10).max(100),
  anchor: ModalAnchorSchema.default('center'),
  dimBackdrop: z.boolean().default(true),
  visibleBind: z.string().min(1),
  root: WidgetNodeSchema,
});
export type ModalLayer = z.infer<typeof ModalLayerSchema>;

export const KeyBindingSchema = z.object({
  key: z.string().min(1),
  action: z.string().min(1),
  description: z.string(),
  targetModalId: z.string().optional(),
});
export type KeyBinding = z.infer<typeof KeyBindingSchema>;

export const AnimationClipSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  fps: z.number().int().min(1).max(60).default(8),
  frames: z.array(z.string()).min(1),
});
export type AnimationClip = z.infer<typeof AnimationClipSchema>;

export const TuiSceneSchema = z.object({
  version: z.literal(SCENE_VERSION),
  name: z.string().min(1),
  description: z.string().optional(),
  width: z.number().int().min(20).max(300).default(100),
  height: z.number().int().min(10).max(120).default(30),
  theme: ThemeIdSchema.default('tokyo-night'),
  state: z.record(z.string(), StateFieldSchema).default({}),
  keybindings: z.array(KeyBindingSchema).default([]),
  animations: z.array(AnimationClipSchema).default([]),
  root: LayoutNodeSchema,
  modals: z.array(ModalLayerSchema).default([]),
});
export type TuiScene = z.infer<typeof TuiSceneSchema>;
