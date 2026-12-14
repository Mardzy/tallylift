// A line-based three-way merge, for when GitHub's copy of a file changed while this device had unsynced edits.
// Changes on different lines are combined, and lines both sides added at the same place are both kept (GitHub's first).
// Changes to the same existing lines are a conflict (null), never a guess.

interface Hunk {
  /** Base lines [start, end) are replaced by `lines`. start === end is a pure insertion. */
  start: number;
  end: number;
  lines: string[];
}

/** Longest common subsequence as matched index pairs (files here are small, so O(n·m) is fine). */
function lcs(a: string[], b: string[]): [number, number][] {
  const n = a.length;
  const m = b.length;
  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    const row = dp[i]!;
    const next = dp[i + 1]!;
    for (let j = m - 1; j >= 0; j--) row[j] = a[i] === b[j] ? next[j + 1]! + 1 : Math.max(next[j]!, row[j + 1]!);
  }
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) pairs.push([i++, j++]);
    else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
    else j++;
  }
  return pairs;
}

function diff(base: string[], side: string[]): Hunk[] {
  const hunks: Hunk[] = [];
  let bi = 0;
  let si = 0;
  for (const [b, s] of [...lcs(base, side), [base.length, side.length] as [number, number]]) {
    if (b > bi || s > si) hunks.push({ start: bi, end: b, lines: side.slice(si, s) });
    bi = b + 1;
    si = s + 1;
  }
  return hunks;
}

function overlaps(a: Hunk, b: Hunk): boolean {
  if (a.start === b.start) return true;
  if (a.start === a.end) return b.start < a.start && a.start < b.end;
  if (b.start === b.end) return a.start < b.start && b.start < a.end;
  return a.start < b.end && b.start < a.end;
}

/** Apply `hunks` (sorted, inside [from, to)) to base lines [from, to). */
function applyRange(base: string[], hunks: Hunk[], from: number, to: number): string[] {
  const out: string[] = [];
  let i = from;
  for (const h of hunks) {
    out.push(...base.slice(i, h.start), ...h.lines);
    i = h.end;
  }
  out.push(...base.slice(i, to));
  return out;
}

/** Merge `mine` and `theirs`, both edited from `base`. Returns the merged text, or null on a conflict. */
export function merge3(base: string, mine: string, theirs: string): string | null {
  if (mine === theirs || theirs === base) return mine;
  if (mine === base) return theirs;
  const b = base.split("\n");
  const tagged = [
    ...diff(b, mine.split("\n")).map((h) => ({ h, mine: true })),
    ...diff(b, theirs.split("\n")).map((h) => ({ h, mine: false })),
  ].sort((x, y) => x.h.start - y.h.start || x.h.end - y.h.end);
  const out: string[] = [];
  let pos = 0;
  let k = 0;
  while (k < tagged.length) {
    // Grow a group of hunks that touch each other.
    const group = [tagged[k]!];
    let start = tagged[k]!.h.start;
    let end = tagged[k]!.h.end;
    k++;
    while (k < tagged.length && group.some((g) => overlaps(g.h, tagged[k]!.h))) {
      const t = tagged[k++]!;
      group.push(t);
      start = Math.min(start, t.h.start);
      end = Math.max(end, t.h.end);
    }
    out.push(...b.slice(pos, start));
    const mineHunks = group.filter((g) => g.mine).map((g) => g.h);
    const theirHunks = group.filter((g) => !g.mine).map((g) => g.h);
    const mineText = applyRange(b, mineHunks, start, end);
    if (!theirHunks.length) out.push(...mineText);
    else if (!mineHunks.length) out.push(...applyRange(b, theirHunks, start, end));
    else {
      const theirText = applyRange(b, theirHunks, start, end);
      if (mineText.join("\n") === theirText.join("\n")) out.push(...mineText);
      else if (group.every((g) => g.h.start === start && g.h.end === start)) {
        // Both only added lines at the same place (a set logged here, a line added by a coach chat): keep both, GitHub's first.
        out.push(...theirHunks.flatMap((h) => h.lines), ...mineHunks.flatMap((h) => h.lines));
      } else return null;
    }
    pos = end;
  }
  out.push(...b.slice(pos));
  return out.join("\n");
}
