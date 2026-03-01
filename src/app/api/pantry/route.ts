import { NextRequest, NextResponse } from "next/server";
import { mistralChat } from "@/lib/mistral";

export async function POST(req: NextRequest) {
  try {
    const { ingredients_used, current_pantry } = await req.json();

    const prompt = `User just cooked a recipe using these ingredients: ${JSON.stringify(ingredients_used)}

Their current pantry: ${JSON.stringify(current_pantry)}

For each used ingredient, determine the new status:
- "depleted": fully used up (e.g. the last 2 eggs, a single chicken breast)
- "low": partially used, some remains (e.g. used some flour, half the cheese)
- "ok": barely made a dent (e.g. salt, olive oil, large supply staples)

Return JSON: { "updates": [{ "ingredient": "ingredient name", "new_status": "ok" | "low" | "depleted" }] }`;

    const result = await mistralChat(prompt);
    const parsed = JSON.parse(result);

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Pantry update error:", err);
    return NextResponse.json(
      { error: "Failed to update pantry" },
      { status: 500 }
    );
  }
}
