// Silo 2: the wizard's plan checks before a split is written.
import { describe, expect, test } from "vitest";
import { buildPlan, customPlan, TEMPLATES, validatePlan, type Plan } from "../lib/templates.ts";

const filled = (names: string[]): Plan => {
  const plan = customPlan(names, names.length);
  plan.sessions.forEach((s) => s.slots.push({ exercise: "Leg Press", sets: 3, reps: [8, 12], kg: 60 }));
  return plan;
};

describe("validatePlan", () => {
  test("every sample split is valid as built", () => {
    for (const t of TEMPLATES) for (const days of t.days) expect(validatePlan(buildPlan(t, { goal: "muscle", days, minutes: 60, experience: "beginner" })), t.id).toEqual([]);
  });

  describe("empty sessions", () => {
    test("a session with no exercises", () => {
      expect(validatePlan(customPlan(["Day 1"], 1))).toEqual(["Day 1 has no exercises yet"]);
    });
    test("a plan with no sessions has an empty rotation", () => {
      expect(validatePlan({ name: "X", description: "", rotation: [], sessions: [], days: 3 })).toEqual(["The rotation is empty: add at least one session to it"]);
    });
    test("a blank name is reported once, however many sessions have one", () => {
      const plan = filled(["A", "B"]);
      plan.sessions.forEach((s) => (s.name = "  "));
      plan.rotation = ["A"];
      expect(validatePlan(plan).filter((e) => e === "Every session needs a name")).toHaveLength(1);
    });
  });

  describe("duplicate names", () => {
    test("names match regardless of case and surrounding spaces", () => {
      const plan = filled(["Push", "Pull"]);
      plan.sessions[1]!.name = " push ";
      expect(validatePlan(plan)).toContain('Two sessions are called "push"');
    });
    test("a session listed twice in the rotation is fine", () => {
      const plan = filled(["Push", "Pull"]);
      plan.rotation = ["Push", "Pull", "Push"];
      expect(validatePlan(plan)).toEqual([]);
    });
    test("names can't hold the characters program.md uses for structure", () => {
      for (const bad of ["A|B", "#1", "A → B"]) {
        const plan = filled([bad]);
        expect(validatePlan(plan).join(), bad).toMatch(/can't contain/);
      }
    });
  });

  describe("missing exercises", () => {
    test("a slot with no exercise chosen", () => {
      const plan = filled(["Push"]);
      plan.sessions[0]!.slots.push({ exercise: " ", sets: 3, reps: [8, 12], kg: 20 });
      expect(validatePlan(plan)).toEqual(["Push: every slot needs an exercise"]);
    });
    test("sets outside 1 to 10", () => {
      const plan = filled(["Push"]);
      plan.sessions[0]!.slots[0]!.sets = 11;
      expect(validatePlan(plan)).toEqual(["Push: sets must be 1 to 10"]);
    });
    test("a rotation entry with no session behind it", () => {
      const plan = filled(["Push", "Pull"]);
      plan.rotation = ["Push", "Legs"];
      expect(validatePlan(plan)).toEqual(["The rotation names a session that does not exist"]);
    });
  });
});
