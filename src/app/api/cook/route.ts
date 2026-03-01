import { NextRequest, NextResponse } from "next/server";
import { mistralChat } from "@/lib/mistral";
import { Recipe } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const { question, recipe, currentStepIndex } = (await req.json()) as {
      question: string;
      recipe: Recipe;
      currentStepIndex: number;
    };

    const numberedSteps = recipe.steps
      .map((s, i) => `${i + 1}. ${s}`)
      .join("\n");

    const currentStepText = recipe.steps[currentStepIndex] || "";

    const prompt = `You are a friendly cooking assistant helping someone make ${recipe.name}.

Full recipe steps:
${numberedSteps}

They are currently on step ${currentStepIndex + 1}: "${currentStepText}"

They just asked you (via voice): "${question}"

IMPORTANT RULES:
- Answer THEIR SPECIFIC QUESTION directly. Do not repeat or narrate the current step.
- If they ask about adding/substituting/modifying an ingredient, answer about THAT ingredient specifically.
- Be conversational and concise — 1-3 sentences max.
- No markdown, no bullets, no numbered lists — this will be read aloud.
- Only set next_step (0-based index) if they explicitly want to move to the next step.
- If their question is unrelated to advancing steps, set next_step to null.

Return JSON: { "response": "your answer here", "next_step": <number or null> }`;

    const result = await mistralChat(prompt);
    const parsed = JSON.parse(result);

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Cook error:", err);
    return NextResponse.json(
      { error: "Failed to process cooking question" },
      { status: 500 }
    );
  }
}
