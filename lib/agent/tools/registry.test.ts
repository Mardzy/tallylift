import { describe, expect, it } from 'vitest';
import { AGENT_TOOLS, createToolRegistry } from './registry.ts';
import { logSet, TEST_TOOLS } from './test-tools.ts';

/** Every object in a JSON schema, at any depth. */
function objectsIn(node: unknown): Record<string, unknown>[] {
  if (Array.isArray(node)) return node.flatMap(objectsIn);
  if (typeof node !== 'object' || node === null) return [];
  const schema = node as Record<string, unknown>;
  const own = schema.type === 'object' ? [schema] : [];
  return [...own, ...Object.values(schema).flatMap(objectsIn)];
}

describe('every registered tool', () => {
  // The app's tools (empty until #121-#124 add theirs) and the test tools, so this runs today and keeps running.
  const registry = createToolRegistry([...AGENT_TOOLS, ...TEST_TOOLS]);

  it.each(registry.definitions.map(d => [d.name, d] as const))('%s is strict', (_name, definition) => {
    expect(definition.strict).toBe(true);
    expect(definition.description).not.toBe('');
    expect(definition.input_schema.type).toBe('object');
    for (const object of objectsIn(definition.input_schema)) expect(object.additionalProperties).toBe(false);
  });
});

describe('createToolRegistry', () => {
  it('looks tools up by name', () => {
    const registry = createToolRegistry(TEST_TOOLS);
    expect(registry.get('log_set')).toBe(logSet);
    expect(registry.get('made_up')).toBeUndefined();
    expect(registry.definitions.map(d => d.name)).toEqual(TEST_TOOLS.map(t => t.definition.name));
  });

  it('refuses two tools with one name', () => {
    expect(() => createToolRegistry([logSet, logSet])).toThrow();
  });
});
