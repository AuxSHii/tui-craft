import type { FreeformScene } from '../ir/freeform.js';
import { bubbleteaTarget } from './bubbletea.js';
import type { CodegenOutput, CodegenTarget, CodegenTargetId } from './interface.js';
import { ratatuiTarget } from './ratatui.js';

export * from './interface.js';
export * from './ratatui.js';
export * from './bubbletea.js';

export const CODEGEN_TARGETS: Record<CodegenTargetId, CodegenTarget> = {
  ratatui: ratatuiTarget,
  bubbletea: bubbleteaTarget,
};

export function generateCode(scene: FreeformScene, target: CodegenTargetId): CodegenOutput {
  return CODEGEN_TARGETS[target].generate(scene);
}
