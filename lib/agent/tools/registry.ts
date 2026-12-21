// Every tool the AI coach can call (#120): the definitions sent to the model, and a lookup by name for its calls.
import { EXERCISE_TOOLS } from './exercises.ts';
import { PROFILE_TOOLS } from './profile.ts';
import { READ_TOOLS, type ReadTool } from './read.ts';
import { SET_TOOLS } from './sets.ts';
import { SPLIT_TOOLS } from './splits.ts';
import type { ToolDefinition, WriteTool } from './write.ts';

/** Any tool the registry holds: a write tool, or a read tool (tier `read`, #125: isReadTool tells them apart). */
export type AgentTool = WriteTool | ReadTool;

export interface ToolRegistry {
  /** The `tools` array for the Messages API, in registration order (a stable order keeps the prompt cache warm). */
  readonly definitions: ToolDefinition[];
  /** The tool the model named, or undefined for a name it made up. */
  get(name: string): AgentTool | undefined;
}

/** The AI coach's tools. The command issues (#121-#124) add theirs here; registry.test.ts checks each is strict. */
export const AGENT_TOOLS: AgentTool[] = [
  ...READ_TOOLS,
  ...SET_TOOLS,
  ...PROFILE_TOOLS,
  ...SPLIT_TOOLS,
  ...EXERCISE_TOOLS,
];

/** Build the registry; throws on a duplicate name, since the model could never pick between them. */
export function createToolRegistry(tools: AgentTool[]): ToolRegistry {
  const byName = new Map<string, AgentTool>();
  for (const tool of tools) {
    const { name } = tool.definition;
    if (byName.has(name)) throw new Error(`two tools named ${name}`);
    byName.set(name, tool);
  }
  return { definitions: tools.map(t => t.definition), get: name => byName.get(name) };
}
