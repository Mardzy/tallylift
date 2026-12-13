// Food logging through Claude: free text and/or one photo in, a structured entry out.
// Only the returned text (names, grams, kcal, macros) is kept; the photo is discarded after the call.
import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { MODEL, type Photo } from "./claude";

export const FoodItem = z.object({
  name: z.string().describe("Food name in the user's words, with brand when known"),
  grams: z.number().describe("Estimated weight eaten, in grams"),
  serving: z.string().nullable().describe("How the user counted it, like '2 burritos' or '250 ml', or null"),
  kcal: z.number(),
  protein: z.number().describe("grams"),
  fat: z.number().describe("grams"),
  carbs: z.number().describe("grams"),
});
export const FoodEntry = z.object({
  name: z.string().describe("Short name for the whole meal, like 'Breakfast: porridge and banana'"),
  items: z.array(FoodItem),
  note: z.string().nullable().describe("One short sentence on any big assumption, or null"),
});
export type FoodItem = z.infer<typeof FoodItem>;
export type FoodEntry = z.infer<typeof FoodEntry>;

const SYSTEM = `You turn a lifter's meal description or meal photo into a food diary entry.
Estimate the weight in grams of each food eaten and its energy and macros for that weight (not per 100 g).
Use the brand's label values when the user names a brand you know; otherwise use typical values.
When a photo shows a nutrition label, read the numbers from it. Keep one item per distinct food.
If the amount is unclear, assume a typical single portion and say so in the note.`;

export async function estimateFood(client: Anthropic, input: { text: string; photo?: Photo }): Promise<FoodEntry> {
  const content: Anthropic.ContentBlockParam[] = [];
  if (input.photo) content.push({ type: "image", source: { type: "base64", media_type: input.photo.mediaType, data: input.photo.base64 } });
  content.push({ type: "text", text: input.text.trim() || "Log what is in this photo." });
  const res = await client.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    system: SYSTEM,
    output_config: { effort: "low", format: zodOutputFormat(FoodEntry) },
    messages: [{ role: "user", content }],
  });
  if (res.stop_reason === "refusal") throw new Error("Claude declined to read this one. Try describing the meal in words.");
  if (!res.parsed_output) throw new Error("Claude's answer couldn't be read. Try again.");
  return res.parsed_output;
}

/** Day totals for the header: kcal and macros, rounded for display. */
export function totals(items: Pick<FoodItem, "kcal" | "protein" | "fat" | "carbs">[]) {
  const sum = (k: "kcal" | "protein" | "fat" | "carbs") => Math.round(items.reduce((a, i) => a + i[k], 0));
  return { kcal: sum("kcal"), protein: sum("protein"), fat: sum("fat"), carbs: sum("carbs") };
}
