import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { affected, SILO_TAGS } from "../scripts/ci-affected.ts";

const ALL = [...SILO_TAGS, "untagged"];

describe("which CI jobs a PR needs", () => {
  it("docs and editor config: lint only", () => {
    expect(affected([".claude/settings.json", "README.md", "docs/data-format.md", "biome.json"])).toMatchObject({
      app: false,
      e2e: [],
      visual: false,
      cargo: false,
    });
  });

  it("a silo file: that silo, @shell and visual", () => {
    expect(affected(["src/Workout.tsx"])).toMatchObject({ app: true, e2e: ["@train", "@shell"], visual: true, cargo: false });
    expect(affected(["lib/review.ts", "e2e/library.spec.ts"]).e2e).toEqual(["@shell", "@library", "@results"]);
  });

  it("a shared or unknown file: every e2e job", () => {
    for (const f of ["lib/types.ts", "src/Loaded.tsx", "e2e/helpers.ts", "playwright.config.ts", "src/brand-new.tsx", "e2e/new.spec.ts"]) {
      expect(affected([f]).e2e, f).toEqual(ALL);
    }
  });

  it("CI and toolchain files: everything, cargo included", () => {
    for (const f of [".github/workflows/check.yml", "package.json", "pnpm-lock.yaml", "scripts/ci-affected.ts"]) {
      expect(affected([f]), f).toMatchObject({ app: true, e2e: ALL, visual: true, cargo: true });
    }
  });

  it("native shell: cargo only; native TypeScript: typecheck/unit/build", () => {
    expect(affected(["src-tauri/src/lib.rs"])).toMatchObject({ app: false, e2e: [], visual: false, cargo: true });
    expect(affected(["src/data/tauri-fs.ts"])).toMatchObject({ app: true, e2e: [], visual: false, cargo: false });
  });

  it("unit tests and visual baselines run only their own job", () => {
    expect(affected(["test/units.test.ts"])).toMatchObject({ app: true, e2e: [], visual: false });
    expect(affected(["e2e/visual/__screenshots__/train-light.png"])).toMatchObject({ e2e: [], visual: true });
  });

  it("every e2e spec in the repo is mapped to its own silo", () => {
    for (const spec of readdirSync("e2e").filter((f) => f.endsWith(".spec.ts"))) {
      const tag = `@${spec.replace(".spec.ts", "")}`;
      expect(affected([`e2e/${spec}`]).e2e, spec).toContain(tag);
      expect(affected([`e2e/${spec}`]).e2e, spec).not.toContain("untagged");
    }
  });
});
