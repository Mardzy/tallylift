// Change files and the changelog (docs/releasing.md, "Change files and the changelog").
//   node scripts/changes.ts add --type patch --message "fix: ..."   write change/tallylift-<uuid>.json (pnpm run change)
//   node scripts/changes.ts check                       validate every file in change/
//   git diff --name-status --no-renames <base> HEAD | node scripts/changes.ts require
//                                                       fail when the diff needs a change file and adds none
//   node scripts/changes.ts next <stable|beta>          print the version the pending change files lead to
//   node scripts/changes.ts release <stable|beta> [--version x.y.z [--allow-lower]] [--date YYYY-MM-DD]
//                                                       exits 3 when there is nothing to release
//                                                       write the version files and CHANGELOG.md, delete the used files
//   node scripts/changes.ts notes <version>             print that version's changelog section (GitHub Release notes)
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { releaseVersion } from './release-version.ts';
import { SEMVER, setVersion } from './version-files.ts';

export type Bump = 'patch' | 'minor' | 'major';
/** Fluent UI's beachball types: `none` is a change nobody using the app sees, so it stays out of the changelog. */
export type ChangeType = Bump | 'none';
export type Channel = 'stable' | 'beta';
export interface Change {
  file: string;
  type: ChangeType;
  comment: string;
}

const BUMPS: Bump[] = ['patch', 'minor', 'major'];
const TYPES: ChangeType[] = ['none', ...BUMPS];
export const MAX_TEXT = 200;
/** The Conventional Commits types (the industry standard, and what Fluent UI uses). The comment starts with one, as in `fix: ...`, exactly that shape, no scope; it decides the heading in the changelog. */
export const PREFIXES = [
  'feat',
  'fix',
  'perf',
  'refactor',
  'docs',
  'style',
  'test',
  'build',
  'ci',
  'chore',
  'revert',
] as const;
const GROUPS: Record<string, string> = { feat: 'New', fix: 'Fixes', perf: 'Faster' };
const OTHER = 'Other changes';
const GROUP_ORDER = ['New', 'Fixes', 'Faster', 'Other changes'];
const root = (file: string) => fileURLToPath(new URL(`../${file}`, import.meta.url));

/** `fix: Stopped the timer jumping` -> `{ prefix: 'fix', text: 'Stopped the timer jumping' }`. */
export function splitComment(comment: string): { prefix: string; text: string } | undefined {
  const m = new RegExp(`^(${PREFIXES.join('|')}): (\\S.*)$`).exec(comment);
  return m ? { prefix: m[1]!, text: m[2]! } : undefined;
}

/** Parse one change file (beachball's shape: type and comment). Throws a message that names the file and says what to fix. */
export function parseChange(file: string, content: string): Change {
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch {
    throw new Error(`${file}: not valid JSON. Make files with pnpm run change`);
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new Error(`${file}: expected a JSON object`);
  const { type, comment, ...extra } = data as Record<string, unknown>;
  const unknown = Object.keys(extra).filter(k => k !== 'packageName');
  if (unknown.length)
    throw new Error(`${file}: only "type", "comment" and "packageName" are allowed, found "${unknown.join('", "')}"`);
  if (typeof type !== 'string' || !TYPES.includes(type as ChangeType))
    throw new Error(`${file}: type must be ${TYPES.join(', ')}, got "${String(type)}"`);
  if (typeof comment !== 'string') throw new Error(`${file}: comment must be text`);
  const split = splitComment(comment);
  if (!split)
    throw new Error(
      `${file}: start the comment with ${PREFIXES.map(p => `"${p}: "`).join(', ')}, for example "fix: Stopped the timer jumping"`,
    );
  if (split.text.length > MAX_TEXT)
    throw new Error(`${file}: ${split.text.length} characters, at most ${MAX_TEXT}. Say it shorter`);
  return { file, type: type as ChangeType, comment };
}

/** Every change file in the folder, in file-name order. */
export function readChanges(dir = root('change')): Change[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter(name => name.endsWith('.json'))
    .sort()
    .map(name => parseChange(`change/${name}`, readFileSync(`${dir}/${name}`, 'utf8')));
}

/** The file `pnpm run change` writes: `tallylift-<uuid>.json`, a fresh name so two PRs never collide (as in Fluent UI). */
export function writeChange(type: ChangeType, comment: string, dir = root('change')): Change {
  const name = `tallylift-${randomUUID()}.json`;
  const file = `change/${name}`;
  const change = parseChange(file, JSON.stringify({ type, comment }));
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${name}`, `${JSON.stringify({ type, comment, packageName: 'tallylift' }, null, 2)}\n`);
  return change;
}

const CHANGE_FILE = /^change\/[^/]+\.json$/;
/** Tests and screenshots: a PR that changes nothing else needs no change file. A README under test/ or e2e/ is docs, so it does. */
const NO_CHANGE_FILE_NEEDED = [
  /^(?:test|e2e)\/(?!(?:.*\/)?README\.md$)/,
  /^(?:src|lib)\/.*\.test\.tsx?$/,
  /^docs\/screenshots\//,
];

/**
 * The files of a `git diff --name-status --no-renames` that call for a change file (code, CI, docs) when the diff adds
 * none. Empty when the diff is fine: it adds one, deletes one (reverting a change takes its file with it), or touches
 * only tests, screenshots and existing change files.
 */
export function filesWithoutChangeFile(diff: string): string[] {
  const entries = diff
    .split('\n')
    .filter(line => line.includes('\t'))
    .map(line => ({ status: line.slice(0, line.indexOf('\t')), file: line.slice(line.indexOf('\t') + 1).trim() }));
  if (entries.some(e => (e.status === 'A' || e.status === 'D') && CHANGE_FILE.test(e.file))) return [];
  return entries.map(e => e.file).filter(f => !CHANGE_FILE.test(f) && !NO_CHANGE_FILE_NEEDED.some(r => r.test(f)));
}

export function highestBump(changes: Change[]): Bump | undefined {
  return changes.reduce<Bump | undefined>((best, c) => {
    if (c.type === 'none') return best;
    return best === undefined || BUMPS.indexOf(c.type) > BUMPS.indexOf(best) ? c.type : best;
  }, undefined);
}

function parts(version: string) {
  const m = SEMVER.exec(version);
  if (!m) throw new Error(`Not a release version: "${version}"`);
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    beta: m[4] === undefined ? undefined : Number(m[4]),
  };
}

/** `0.4.0-beta.2` -> `0.4.0`. */
export function baseOf(version: string): string {
  const p = parts(version);
  return `${p.major}.${p.minor}.${p.patch}`;
}

/**
 * The next version. From a stable `0.4.0` the highest bump decides (`0.5.0`), as a stable or as `-beta.1`.
 * From a testing build `0.5.0-beta.1` the target `0.5.0` is already chosen: the next beta is `-beta.2`, and stable drops the suffix.
 */
export function nextVersion(current: string, bump: Bump, channel: Channel): string {
  const p = parts(current);
  if (p.beta !== undefined) {
    const next = channel === 'beta' ? `${baseOf(current)}-beta.${p.beta + 1}` : baseOf(current);
    if (!SEMVER.test(next))
      throw new Error(
        `"${next}" is not a release version: a testing build can only go up to -beta.98. Release the stable version`,
      );
    return next;
  }
  const base =
    bump === 'major'
      ? `${p.major + 1}.0.0`
      : bump === 'minor'
        ? `${p.major}.${p.minor + 1}.0`
        : `${p.major}.${p.minor}.${p.patch + 1}`;
  return channel === 'beta' ? `${base}-beta.1` : base;
}

const HEADER = `# Changelog

What changed in each TallyLift release, in plain language. The newest release is first. Written from the files in
[change/](change/README.md) when a release is made; shown in the app under More > About > What's new.
`;

/** One release's section: "## 0.5.0 - 2026-12-26" and its bullets, grouped by the comment's prefix. `none` changes are left out. */
export function renderSection(version: string, date: string, changes: Change[]): string {
  const entries = changes.filter(c => c.type !== 'none').map(c => splitComment(c.comment)!);
  const groups = GROUP_ORDER.map(title => ({
    title,
    items: entries.filter(e => (GROUPS[e.prefix] ?? OTHER) === title),
  }))
    .filter(g => g.items.length)
    .map(g => `### ${g.title}\n\n${g.items.map(e => `- ${e.text}`).join('\n')}`);
  return `## ${version} - ${date}\n\n${groups.join('\n\n')}\n`;
}

const SECTION = /^## (\S+) - (\d{4}-\d{2}-\d{2})$/;

/** Split a changelog into its release sections. */
export function sections(changelog: string): { version: string; date: string; body: string }[] {
  const out: { version: string; date: string; lines: string[] }[] = [];
  for (const line of changelog.split(/\r?\n/)) {
    const m = SECTION.exec(line);
    if (m) out.push({ version: m[1]!, date: m[2]!, lines: [] });
    else out.at(-1)?.lines.push(line);
  }
  return out.map(s => ({ version: s.version, date: s.date, body: s.lines.join('\n').trim() }));
}

/** The notes of one version, or undefined. */
export function notesFor(changelog: string, version: string): string | undefined {
  return sections(changelog).find(s => s.version === version)?.body;
}

/**
 * Put a new section first. Earlier testing builds of the same x.y.z are replaced: the new section lists every change of
 * that release so far (the files stay until the stable release), so a stable release's notes hold all of its betas.
 */
export function addSection(changelog: string, version: string, date: string, changes: Change[]): string {
  const base = baseOf(version);
  const kept = sections(changelog).filter(s => s.version !== version && baseOf(s.version) !== base);
  const body = [renderSection(version, date, changes), ...kept.map(s => `## ${s.version} - ${s.date}\n\n${s.body}\n`)];
  return `${HEADER}\n${body.join('\n')}`;
}

/** Not a failure: the release PR just used the files up, or only `none` changes landed. The CLI exits with NOTHING_TO_RELEASE so a workflow can tell. */
export class NothingToRelease extends Error {}
export const NOTHING_TO_RELEASE = 3;

export interface ReleasePlan {
  version: string;
  changelog: string;
  consume: boolean;
}

/** What `release` does, without touching disk. A testing build keeps the change files; a stable release uses them up. */
export function planRelease(
  current: string,
  changes: Change[],
  changelog: string,
  channel: Channel,
  date: string,
  forced?: string,
  allowLower = false,
): ReleasePlan {
  const bump = highestBump(changes);
  if (!bump) throw new NothingToRelease('No change files in change/ with a type above none, nothing to release');
  const version = forced ?? nextVersion(current, bump, channel);
  if (!SEMVER.test(version)) throw new Error(`"${version}" is not a release version`);
  // A version that is not higher would give Android a lower versionCode: an installed app refuses it. Only the very first release may go lower (0.1.0 -> 0.1.0-beta.1).
  if (!allowLower && releaseVersion(version).versionCode <= releaseVersion(current).versionCode)
    throw new Error(
      `${version} is not higher than the current version ${current}. A release must go up (docs/releasing.md)`,
    );
  // A testing build keeps the change files, so a later `none` file alone would otherwise cut a beta with the same notes.
  const section = renderSection(version, date, changes);
  const notes = section.slice(section.indexOf('\n')).trim();
  if (!forced && channel === 'beta' && current.includes('-') && notesFor(changelog, current) === notes)
    throw new NothingToRelease(`Nothing new for users since ${current}`);
  return { version, changelog: addSection(changelog, version, date, changes), consume: !version.includes('-') };
}

function run(args: string[]): void {
  const [command = '', ...rest] = args;
  const flag = (name: string) => (rest.includes(`--${name}`) ? rest[rest.indexOf(`--${name}`) + 1] : undefined);
  const channelArg = rest.find(a => !a.startsWith('--') && rest[rest.indexOf(a) - 1]?.startsWith('--') !== true);
  if ((command === 'next' || command === 'release') && channelArg !== 'stable' && channelArg !== 'beta')
    throw new Error(`Say which channel: "stable" or "beta", got "${channelArg ?? ''}"`);
  const channel = channelArg as Channel;
  const current = (JSON.parse(readFileSync(root('package.json'), 'utf8')) as { version: string }).version;
  const changelogPath = root('CHANGELOG.md');
  const changelog = existsSync(changelogPath) ? readFileSync(changelogPath, 'utf8') : '';
  const changes = readChanges();
  if (command === 'add') {
    const [type, message] = [flag('type'), flag('message')];
    if (!type || !message)
      throw new Error('Usage: pnpm run change --type <patch|minor|major|none> --message "fix: <sentence>"');
    console.log(writeChange(type as ChangeType, message).file);
  } else if (command === 'check') {
    console.log(`${changes.length} change file(s) are valid`);
  } else if (command === 'require') {
    const missing = filesWithoutChangeFile(readFileSync(0, 'utf8'));
    if (missing.length)
      throw new Error(
        `This PR changes code, CI or docs but adds no change file. Run: pnpm run change --type <patch|minor|major|none> --message "fix: <sentence>" (change/README.md). Files that need one:\n${missing.map(f => `- ${f}`).join('\n')}`,
      );
    console.log('No change file is missing');
  } else if (command === 'next' || command === 'release') {
    const date = flag('date') ?? new Date().toISOString().slice(0, 10);
    const plan = planRelease(
      current,
      changes,
      changelog,
      channel,
      date,
      flag('version'),
      rest.includes('--allow-lower'),
    );
    if (command === 'next') return void console.log(plan.version);
    setVersion(plan.version);
    writeFileSync(changelogPath, plan.changelog);
    if (plan.consume) for (const c of changes) rmSync(root(c.file));
    console.log(plan.version);
  } else if (command === 'notes') {
    const notes = notesFor(changelog, rest[0] ?? '');
    if (notes === undefined) throw new Error(`CHANGELOG.md has no section for "${rest[0] ?? ''}"`);
    console.log(notes);
  } else {
    throw new Error(
      'Usage: node scripts/changes.ts add --type <type> --message <text> | check | require | next [stable|beta] | release [stable|beta] | notes <version>',
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    run(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = error instanceof NothingToRelease ? NOTHING_TO_RELEASE : 1;
  }
}
