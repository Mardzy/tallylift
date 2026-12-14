// Silo 2: every split the wizard offers comes round in the right order, week after week.
import { describe, expect, test } from "vitest";
import { buildPlan, customPlan, planToProgram, rotationFor, suggestTemplate, templateFor, type Answers, type SplitType } from "../lib/templates.ts";
import { noBackToBack, runSessions, runToday } from "./plan-helpers.ts";

const answers = (days: number): Answers => ({ goal: "muscle", days, minutes: 60, experience: "intermediate" });
const split = (type: Exclude<SplitType, "custom">, days: number) => planToProgram(buildPlan(templateFor(type, days), answers(days)));
const repeat = (cycle: string[], n: number) => Array.from({ length: n }, (_, i) => cycle[i % cycle.length]!);

const PPL = ["Push", "Pull", "Legs"];

describe("push / pull / legs", () => {
  test.each([3, 4, 5, 6])("%i days a week: Push, Pull, Legs in turn for two weeks, never the same session twice in a row", (days) => {
    const seq = runSessions(split("ppl", days), days * 2);
    expect(seq).toEqual(repeat(PPL, days * 2));
    expect(noBackToBack(seq)).toBe(true);
  });

  test("6 days lists the cycle twice; 4 and 5 days roll the 3-session cycle on", () => {
    expect(buildPlan(templateFor("ppl", 6), answers(6)).rotation).toEqual([...PPL, ...PPL]);
    expect(buildPlan(templateFor("ppl", 4), answers(4)).rotation).toEqual(PPL);
    expect(buildPlan(templateFor("ppl", 5), answers(5)).rotation).toEqual(PPL);
  });

  test("Today plans the same order as nextUp", () => {
    expect(runToday(split("ppl", 4), 8)).toEqual(repeat(PPL, 8));
  });
});

describe("upper / lower", () => {
  const UL = ["Upper A", "Lower A", "Upper B", "Lower B"];
  test.each([3, 4, 5, 6])("%i days: Upper A, Lower A, Upper B, Lower B in turn", (days) => {
    const seq = runSessions(split("upper-lower", days), 12);
    expect(seq).toEqual(repeat(UL, 12));
    expect(noBackToBack(seq)).toBe(true);
  });
});

describe("full body", () => {
  test("2 days: A, B, A, B", () => {
    expect(runSessions(split("full-body", 2), 6)).toEqual(repeat(["Full body A", "Full body B"], 6));
  });
  test("3 days: A, B, C, A, B, C", () => {
    expect(runSessions(split("full-body", 3), 9)).toEqual(repeat(["Full body A", "Full body B", "Full body C"], 9));
  });
  test("4 days on the 3-day template rolls on with no back-to-back session", () => {
    const seq = runSessions(split("full-body", 4), 8);
    expect(seq).toEqual(repeat(["Full body A", "Full body B", "Full body C"], 8));
    expect(noBackToBack(seq)).toBe(true);
  });
});

describe("body-part split", () => {
  test("5 days: one muscle group a day, in order", () => {
    expect(runSessions(split("body-part", 5), 10)).toEqual(repeat(["Chest day", "Back day", "Shoulder day", "Arm day", "Leg day"], 10));
  });
  test("6 days rolls the 5-day cycle on", () => {
    expect(noBackToBack(runSessions(split("body-part", 6), 12))).toBe(true);
  });
});

describe("custom split", () => {
  const custom = (names: string[], days: number) => {
    const plan = customPlan(names, days);
    plan.sessions.forEach((s) => s.slots.push({ exercise: "Leg Press", sets: 3, reps: [8, 12], kg: 60 }));
    return plan;
  };
  test("own names, in the order given", () => {
    expect(runSessions(planToProgram(custom(["Heavy day", "Light day", "Arms"], 3)), 6)).toEqual(repeat(["Heavy day", "Light day", "Arms"], 6));
  });
  test("2 sessions over 4 days list twice; over 3 days they roll on", () => {
    expect(custom(["Heavy day", "Light day"], 4).rotation).toEqual(["Heavy day", "Light day", "Heavy day", "Light day"]);
    expect(custom(["Heavy day", "Light day"], 3).rotation).toEqual(["Heavy day", "Light day"]);
    expect(noBackToBack(runSessions(planToProgram(custom(["Heavy day", "Light day"], 3)), 6))).toBe(true);
  });
});

describe("rotationFor", () => {
  test("repeats only whole trips round the cycle", () => {
    expect(rotationFor(["A", "B"], 1)).toEqual(["A", "B"]);
    expect(rotationFor(["A", "B"], 2)).toEqual(["A", "B"]);
    expect(rotationFor(["A", "B"], 6)).toEqual(["A", "B", "A", "B", "A", "B"]);
    expect(rotationFor(["A", "B", "C"], 5)).toEqual(["A", "B", "C"]);
  });
  test("every suggestion for 2 to 6 days runs without a session twice in a row", () => {
    for (const experience of ["beginner", "intermediate", "advanced"] as const)
      for (let days = 2; days <= 6; days++) {
        const plan = buildPlan(suggestTemplate({ days, experience }), { ...answers(days), experience });
        expect(noBackToBack(runSessions(planToProgram(plan), days * 3)), `${experience}, ${days} days`).toBe(true);
      }
  });
});
