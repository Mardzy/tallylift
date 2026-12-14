// Which CI jobs a PR needs, from the files it changes. Used by the `changes` job in .github/workflows/check.yml.
//
//   git diff --name-only <base> HEAD | node scripts/ci-affected.ts
//
// Prints JSON: { app, e2e, visual, cargo, reasons }.
// - Docs and editor config (markdown, docs/, .claude/) need nothing beyond lint.
// - A file owned by one silo runs that silo's e2e job, plus @shell (navigation crosses every screen) and visual.
// - A shared file, or any file not listed here, runs every e2e job: when in doubt, test everything.
// The silo of each file comes from src/README.md and lib/README.md (Files by silo). Keep the two in step.

export type Affected = {
  /** typecheck, unit and build */
  app: boolean;
  /** e2e matrix entries: silo tags, plus "untagged" when everything runs */
  e2e: string[];
  visual: boolean;
  cargo: boolean;
  /** one line per file: what it triggered and why */
  reasons: string[];
};

export const SILO_TAGS = ["@train", "@shell", "@profile", "@library", "@splits", "@first-run", "@results"];

// Exact paths owned by one silo's e2e tag.
const SILO_FILES: Record<string, string[]> = {
  "@train": [
    "src/Workout.tsx",
    "src/TodayPlan.tsx",
    "src/OneOff.tsx",
    "src/LogSet.tsx",
    "src/components/PhoneSession.tsx",
    "src/components/SessionSheet.tsx",
    "src/components/ExerciseRow.tsx",
    "src/components/SetCell.tsx",
    "e2e/train.spec.ts",
  ],
  "@results": [
    "src/HistoryScreen.tsx",
    "src/pages/ReviewPage.tsx",
    "src/components/Analysis.tsx",
    "src/components/ReviewLifts.tsx",
    "src/components/Proposals.tsx",
    "src/components/Rules.tsx",
    "lib/review.ts",
    "lib/parse-review.ts",
    "e2e/results.spec.ts",
  ],
  "@library": ["src/ExercisesScreen.tsx", "lib/exercise-edit.ts", "e2e/library.spec.ts"],
  "@splits": ["src/SessionsScreen.tsx", "e2e/splits.spec.ts"],
  "@first-run": ["src/Wizard.tsx", "src/draft.ts", "src/FirstRun.tsx", "src/Onboarding.tsx", "lib/templates.ts", "e2e/first-run.spec.ts"],
  "@profile": [
    "src/ProfileScreen.tsx",
    "src/SettingsScreen.tsx",
    "src/settings.ts",
    "src/useDarkMode.ts",
    "lib/profile.ts",
    "e2e/profile.spec.ts",
  ],
  "@shell": [
    "src/Shell.tsx",
    "src/routes.tsx",
    "src/Page.tsx",
    "src/toast.tsx",
    "src/ConfirmDialog.tsx",
    "src/AboutScreen.tsx",
    "src/components/Header.tsx",
    "src/components/IconButton.tsx",
    "e2e/shell.spec.ts",
  ],
};

const SILO_OF = new Map(Object.entries(SILO_FILES).flatMap(([tag, files]) => files.map((f) => [f, tag] as const)));

const isDocs = (f: string) => f.endsWith(".md") || f.startsWith("docs/") || f.startsWith(".claude/") || f === "LICENSE";
// Only the lint job reads it.
const isLintConfig = (f: string) => f === "biome.json";
const isCargo = (f: string) => f.startsWith("src-tauri/") || f === "scripts/with-cargo.sh";
// Native-only TypeScript: compiled by typecheck and build, never loaded by the browser demo the e2e tests drive.
const isNativeTs = (f: string) => f === "src/data/tauri-fs.ts";
const isUnitOnly = (f: string) => f.startsWith("test/");
const isVisualOnly = (f: string) => f.startsWith("e2e/visual/");
// The CI definition itself and the tool versions: everything runs, cargo included.
const isEverything = (f: string) =>
  f === ".github/workflows/check.yml" ||
  f.startsWith(".github/actions/") ||
  f === "scripts/ci-affected.ts" ||
  f === "package.json" ||
  f === "pnpm-lock.yaml" ||
  f === "pnpm-workspace.yaml" ||
  f === ".nvmrc";

export function affected(files: string[]): Affected {
  const tags = new Set<string>();
  let all = false;
  const out: Affected = { app: false, e2e: [], visual: false, cargo: false, reasons: [] };
  const why = (f: string, what: string) => out.reasons.push(`${f}: ${what}`);

  for (const f of files.map((x) => x.trim()).filter(Boolean)) {
    if (isDocs(f)) {
      why(f, "docs or editor config, lint only");
    } else if (isLintConfig(f)) {
      why(f, "lint config, lint only");
    } else if (isEverything(f)) {
      all = true;
      out.cargo = true;
      why(f, "CI or toolchain, everything");
    } else if (isCargo(f)) {
      out.cargo = true;
      why(f, "native shell, cargo check");
    } else if (isNativeTs(f)) {
      out.app = true;
      why(f, "native-only TypeScript, typecheck/unit/build");
    } else if (isUnitOnly(f)) {
      out.app = true;
      why(f, "unit tests, typecheck/unit/build");
    } else if (isVisualOnly(f)) {
      out.app = true;
      out.visual = true;
      why(f, "visual tests or baselines, visual");
    } else if (SILO_OF.has(f)) {
      const tag = SILO_OF.get(f) as string;
      tags.add(tag);
      why(f, `silo file, e2e ${tag}`);
    } else {
      all = true;
      why(f, "shared or not mapped to a silo, every e2e job");
    }
  }

  if (all) {
    out.e2e = [...SILO_TAGS, "untagged"];
  } else if (tags.size > 0) {
    tags.add("@shell");
    out.e2e = SILO_TAGS.filter((t) => tags.has(t));
  }
  if (out.e2e.length > 0) {
    out.app = true;
    out.visual = true;
  }
  return out;
}

// CLI: changed file names on stdin, JSON on stdout.
if (import.meta.url === `file://${process.argv[1]}`) {
  let input = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) input += chunk;
  console.log(JSON.stringify(affected(input.split("\n"))));
}
