import {
  TuiSceneSchema,
  type LayoutNode,
  type StateFieldType,
  type TuiScene,
  type WidgetKind,
  type WidgetNode,
} from './schema.js';

export type DiagnosticSeverity = 'error' | 'warning';

export interface SceneDiagnostic {
  severity: DiagnosticSeverity;
  path: string;
  message: string;
}

export type SceneValidationResult =
  | { ok: true; scene: TuiScene; diagnostics: SceneDiagnostic[] }
  | { ok: false; diagnostics: SceneDiagnostic[] };

const EXPECTED_BIND_TYPES: Partial<Record<WidgetKind, StateFieldType[]>> = {
  text: ['string'],
  list: ['string[]'],
  table: ['string[]'],
  gauge: ['number'],
  sparkline: ['number[]'],
  tabs: ['string[]', 'number'],
  statusbar: ['string'],
};

function formatPath(path: (string | number)[]): string {
  if (path.length === 0) return '$';
  return path.reduce<string>((acc, seg) => {
    if (typeof seg === 'number') return `${acc}[${seg}]`;
    return acc === '$' ? seg : `${acc}.${seg}`;
  }, '$');
}

function collectNodes(
  node: LayoutNode,
  path: string,
  seenIds: Set<string>,
  widgets: Array<{ widget: WidgetNode; path: string }>,
  diagnostics: SceneDiagnostic[],
): void {
  if (seenIds.has(node.id)) {
    diagnostics.push({
      severity: 'error',
      path: `${path}.id`,
      message: `Duplicate node id "${node.id}". Every split and widget must have a unique id.`,
    });
  } else {
    seenIds.add(node.id);
  }

  if (node.type === 'widget') {
    widgets.push({ widget: node, path });
    return;
  }

  if (node.constraints.length !== node.children.length) {
    diagnostics.push({
      severity: 'error',
      path: `${path}.constraints`,
      message: `Split "${node.id}" has ${node.constraints.length} constraint(s) but ${node.children.length} child(ren). Counts must match.`,
    });
  }

  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child) {
      collectNodes(child, `${path}.children[${i}]`, seenIds, widgets, diagnostics);
    }
  }
}

function validateBinding(
  scene: TuiScene,
  fieldName: string | undefined,
  expected: StateFieldType[] | undefined,
  path: string,
  diagnostics: SceneDiagnostic[],
): void {
  if (!fieldName) return;
  const field = scene.state[fieldName];
  if (!field) {
    diagnostics.push({
      severity: 'error',
      path,
      message: `Binding references unknown state field "${fieldName}".`,
    });
    return;
  }
  if (expected && !expected.includes(field.type)) {
    diagnostics.push({
      severity: 'error',
      path,
      message: `Binding "${fieldName}" has type "${field.type}", expected ${expected.join(' or ')}.`,
    });
  }
}

export function validateScene(input: unknown): SceneValidationResult {
  const parsed = TuiSceneSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      diagnostics: parsed.error.issues.map((issue) => ({
        severity: 'error',
        path: formatPath(issue.path),
        message: issue.message,
      })),
    };
  }

  const scene = parsed.data;
  const diagnostics: SceneDiagnostic[] = [];
  const seenIds = new Set<string>();
  const widgets: Array<{ widget: WidgetNode; path: string }> = [];

  collectNodes(scene.root, 'root', seenIds, widgets, diagnostics);

  const modalIds = new Set<string>();
  for (let i = 0; i < scene.modals.length; i++) {
    const modal = scene.modals[i];
    if (!modal) continue;
    const modalPath = `modals[${i}]`;
    if (modalIds.has(modal.id)) {
      diagnostics.push({
        severity: 'error',
        path: `${modalPath}.id`,
        message: `Duplicate modal id "${modal.id}".`,
      });
    } else {
      modalIds.add(modal.id);
    }
    validateBinding(scene, modal.visibleBind, ['boolean'], `${modalPath}.visibleBind`, diagnostics);
    collectNodes(modal.root, `${modalPath}.root`, seenIds, widgets, diagnostics);
  }

  for (const { widget, path } of widgets) {
    validateBinding(scene, widget.bind, EXPECTED_BIND_TYPES[widget.kind], `${path}.bind`, diagnostics);
  }

  for (let i = 0; i < scene.keybindings.length; i++) {
    const kb = scene.keybindings[i];
    if (!kb) continue;
    if (kb.targetModalId && !modalIds.has(kb.targetModalId)) {
      diagnostics.push({
        severity: 'error',
        path: `keybindings[${i}].targetModalId`,
        message: `Keybinding "${kb.key}" targets unknown modal "${kb.targetModalId}".`,
      });
    }
  }

  const animIds = new Set<string>();
  for (let i = 0; i < scene.animations.length; i++) {
    const clip = scene.animations[i];
    if (!clip) continue;
    if (animIds.has(clip.id)) {
      diagnostics.push({
        severity: 'error',
        path: `animations[${i}].id`,
        message: `Duplicate animation id "${clip.id}".`,
      });
    } else {
      animIds.add(clip.id);
    }
  }

  if (diagnostics.some((d) => d.severity === 'error')) {
    return { ok: false, diagnostics };
  }

  return { ok: true, scene, diagnostics };
}

export function parseSceneJson(json: string): SceneValidationResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      diagnostics: [{ severity: 'error', path: '$', message: `Invalid JSON: ${message}` }],
    };
  }
  return validateScene(raw);
}

export function serializeScene(scene: TuiScene): string {
  return `${JSON.stringify(scene, null, 2)}\n`;
}
