// The rules Train shows: the bullets of the active split's own "## Progression rules" (#966). Pure functions.

export interface ProgramRule {
  /** A bullet's bold lead-in ("Warm-up"), a subheading, or the whole bullet. */
  title: string;
  /** The rest of the bullet, "" when the title says it all. */
  text: string;
}

const HEADING = /^##\s+Progression rules\s*$/i;
const BULLET = /^[-*]\s+(.*)$/;
const SUBHEADING = /^###+\s+(.*)$/;
const LEAD = /^\*\*(.+?):?\*\*:?\s*(.*)$/;
const plain = (s: string): string => s.replace(/\*\*|`/g, '').trim();

function rule(bullet: string): ProgramRule {
  const lead = bullet.match(LEAD);
  return lead ? { title: plain(lead[1]!), text: plain(lead[2]!) } : { title: plain(bullet), text: '' };
}

/** A program with no such section, or no program, has no rules. Indented lines continue the bullet above them. */
export function programRules(markdown: string | null): ProgramRule[] {
  const lines = (markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  const start = lines.findIndex(l => HEADING.test(l));
  if (start < 0) return [];
  const blocks: { bullet: boolean; text: string }[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^##\s/.test(line)) break;
    const heading = line.match(SUBHEADING)?.[1];
    const bullet = line.match(BULLET)?.[1];
    const last = blocks.at(-1);
    if (heading) blocks.push({ bullet: false, text: heading });
    else if (bullet) blocks.push({ bullet: true, text: bullet });
    else if (/^\s+\S/.test(line) && last?.bullet) last.text += ` ${line.trim().replace(BULLET, '$1')}`;
  }
  return blocks.map(b => (b.bullet ? rule(b.text) : { title: plain(b.text), text: '' }));
}
