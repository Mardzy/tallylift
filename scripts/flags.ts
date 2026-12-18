// Feature flags overdue for removal (#64). Every flag has an owner issue and is deleted when that feature ships; a flag
// older than FLAG_MAX_AGE_DAYS is listed here. Information only: CI writes it to the lint job's summary as a warning,
// it never fails a build. Run locally with `pnpm flags`.
import { FLAG_MAX_AGE_DAYS, FLAGS, staleFlags } from '../src/shared/flags/flags.ts';

const stale = staleFlags(FLAGS, new Date());
const lines = [`### Feature flags (${Object.keys(FLAGS).length})`, ''];
if (stale.length === 0) lines.push(`None older than ${FLAG_MAX_AGE_DAYS} days.`);
for (const f of stale) {
  lines.push(`- \`${f.name}\` is ${f.days} days old: ship and remove it, or say why it stays, on #${f.issue}`);
  if (process.env['GITHUB_ACTIONS'])
    console.error(`::warning::Feature flag ${f.name} is ${f.days} days old (#${f.issue})`);
}
console.log(lines.join('\n'));
