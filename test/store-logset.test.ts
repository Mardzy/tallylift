// Edge cases from the review of the data silo: status, RPE spellings, line endings, decimals.
import { describe, expect, test } from "vitest";
import { addSetToLog, updateSetInLog } from "../lib/log-set.ts";
import { coachLogErrors, storeOver } from "./store-helpers.ts";

const at = { date: "2026-12-14", exercise: "Squat" };
const day = (status: string, body: string) => `---\ndate: 2026-12-14\nsession: Legs\nstatus: ${status}\n---\n\n${body}`;

describe("status follows what is logged", () => {
  test("a skipped day (quoted or not) becomes done once a set is logged", () => {
    expect(addSetToLog(day("skipped", "## Actual\n"), { ...at, load: "100", reps: "5" })).toContain("status: done");
    expect(addSetToLog(day('"planned"', "## Plan\n- Squat: 100 x 5\n"), { ...at, load: "100", reps: "5" })).toContain("status: done\n");
  });

  test("deleting the only set of a day without a plan: planned, never done with nothing logged", () => {
    const out = updateSetInLog(day("done", "## Actual\n- Squat: 100x5\n\n## Notes\nKnee felt fine.\n"), "Squat", 0, null);
    expect(out).toBe(day("planned", "## Actual\n\n## Notes\nKnee felt fine.\n"));
    expect(coachLogErrors(out)).toEqual([]);
  });

  test("a day with cardio stays done when its last set is deleted", () => {
    const md = day("done", "## Plan\n- Squat: 100 x 5\n\n## Actual\n- Squat: 100x5\n\n## Cardio\n- Bike: 20 min Z2\n");
    const out = updateSetInLog(md, "Squat", 0, null);
    expect(out).toContain("status: done");
    expect(coachLogErrors(out)).toEqual([]);
  });

  test("through the store: a day the app created is removed when its only set is deleted", async () => {
    const { fs, store } = storeOver({});
    await store.appendSet("alex", "2026-12-14", "Squat", "100", "5");
    expect(await store.updateSet("alex", "2026-12-14", "Squat", 0, null, { load: "100", reps: "5" })).toBe("");
    expect(fs.files).toEqual({});
  });
});

describe("RPE", () => {
  test("every spelling the coach accepts is kept on untouched sets", () => {
    for (const rpe of ["@8", " @8", " @ 8", "@ 8.5"]) {
      const md = `## Actual\n- Squat: 100x5x3${rpe}, 110x2${rpe}\n`;
      const out = updateSetInLog(md, "Squat", 0, { load: "102.5", reps: "5" });
      const kept = rpe.includes("8.5") ? "@8.5" : "@8";
      expect(out, rpe).toBe(`## Actual\n- Squat: 102.5x5, 100x5 ${kept}, 100x5 ${kept}, 110x2${rpe}\n`);
    }
  });

  test("a changed set drops its RPE; an unchanged save keeps the line as written", () => {
    expect(updateSetInLog("## Actual\n- Squat: 100x5@8\n", "Squat", 0, { load: "105", reps: "3" })).toBe("## Actual\n- Squat: 105x3\n");
    expect(updateSetInLog("## Actual\n- Squat: 100x5 @ 8\n", "Squat", 0, { load: "100", reps: "5" })).toBe(
      "## Actual\n- Squat: 100x5 @ 8\n",
    );
  });
});

describe("line endings and decimals", () => {
  const crlf = day("planned", "## Plan\n- Squat: 100 x 5\n\n## Actual\n- Squat: 100x5\n\n## Notes\nok\n").replace(/\n/g, "\r\n");

  test("a CRLF file stays CRLF and only the touched lines change", () => {
    const added = addSetToLog(crlf, { ...at, load: "100", reps: "4" });
    expect(added).toBe(crlf.replace("status: planned", "status: done").replace("- Squat: 100x5\r\n", "- Squat: 100x5, 100x4\r\n"));
    expect(updateSetInLog(added, "Squat", 1, { load: "95", reps: "5" })).toBe(added.replace("100x4", "95x5"));
    expect(
      addSetToLog(crlf.replace(/## Actual\r\n- Squat: 100x5\r\n\r\n/, ""), { ...at, load: "100", reps: "5" })
        .split("\r\n")
        .join(""),
    ).not.toContain("\n");
  });

  test("a comma decimal from the phone keyboard is written with a point", () => {
    expect(addSetToLog("## Actual\n", { ...at, load: "62,5", reps: "8" })).toBe("## Actual\n- Squat: 62.5x8\n");
    expect(updateSetInLog("## Actual\n- Squat: 60x8\n", "Squat", 0, { load: "62,5", reps: "8" })).toBe("## Actual\n- Squat: 62.5x8\n");
  });
});
