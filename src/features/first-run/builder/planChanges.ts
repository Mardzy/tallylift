import type { Plan, PlanIssue, PlanSession } from '../../../../lib/templates';

/** A name not yet taken by a session: the base, then base 2, base 3 and so on. */
export function uniqueName(plan: Plan, base: string): string {
  const taken = plan.sessions.map(s => s.name.toLowerCase());
  let name = base;
  for (let i = 2; taken.includes(name.toLowerCase()); i++) name = `${base} ${i}`;
  return name;
}

/**
 * The plan with one session replaced; when it was renamed, the rotation follows. While another session has the same
 * name the rotation can't tell which one its places mean, so it stays as it is.
 */
export function replaceSession(plan: Plan, index: number, session: PlanSession): Plan {
  const old = plan.sessions[index];
  if (!old) return plan;
  const shared = plan.sessions.some((s, i) => i !== index && s.name === old.name);
  const follow = old.name !== session.name && !shared;
  return {
    ...plan,
    sessions: plan.sessions.map((s, i) => (i === index ? session : s)),
    rotation: follow ? plan.rotation.map(r => (r === old.name ? session.name : r)) : plan.rotation,
  };
}

/** A new empty session at the end, which also comes up last in the rotation. */
export function addSession(plan: Plan, base: string): Plan {
  const name = uniqueName(plan, base);
  return {
    ...plan,
    sessions: [...plan.sessions, { name, description: '', slots: [] }],
    rotation: [...plan.rotation, name],
  };
}

/** A copy of a session just after it, named `<name> copy`, and put in the rotation after the original's last place. */
export function duplicateSession(plan: Plan, index: number, suffix: string): Plan {
  const source = plan.sessions[index];
  if (!source) return plan;
  const name = uniqueName(plan, `${source.name} ${suffix}`);
  const sessions = [...plan.sessions];
  sessions.splice(index + 1, 0, { ...source, name, slots: source.slots.map(slot => ({ ...slot })) });
  const at = plan.rotation.lastIndexOf(source.name);
  const rotation = [...plan.rotation];
  rotation.splice(at < 0 ? rotation.length : at + 1, 0, name);
  return { ...plan, sessions, rotation };
}

/** The plan without a session and without its places in the rotation. The last session stays. */
export function removeSession(plan: Plan, index: number): Plan {
  const gone = plan.sessions[index];
  if (!gone || plan.sessions.length <= 1) return plan;
  return {
    ...plan,
    sessions: plan.sessions.filter((_, i) => i !== index),
    // Another session with the same name keeps its places: the rotation only knows names.
    rotation: plan.sessions.some((s, i) => i !== index && s.name === gone.name)
      ? plan.rotation
      : plan.rotation.filter(r => r !== gone.name),
  };
}

/** The problem of a name another session already has, for the session at `index`: the editor can't see the others. */
export function duplicateNameIssues(plan: Plan, index: number): PlanIssue[] {
  const name = plan.sessions[index]?.name.trim() ?? '';
  const clash = plan.sessions.some(
    (s, i) => i !== index && name !== '' && s.name.trim().toLowerCase() === name.toLowerCase(),
  );
  return clash ? [{ code: 'session-name-duplicate', params: { name } }] : [];
}
