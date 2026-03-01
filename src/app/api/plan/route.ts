import { NextRequest, NextResponse } from "next/server";
import { mistralChat } from "@/lib/mistral";

export async function POST(req: NextRequest) {
  try {
    const { ingredients, activeMealTypes } = await req.json();

    if (!ingredients || !ingredients.length) {
      return NextResponse.json(
        { error: "No ingredients provided" },
        { status: 400 }
      );
    }

    const mealTypes: string[] = activeMealTypes || [
      "breakfast",
      "lunch",
      "snack",
      "dinner",
      "drink",
    ];

    const prompt = `You are an expert chef and meal planner.

The user has these ingredients available: ${ingredients.join(", ")}

Create a 3-day meal plan. For each day, generate meals for these categories only: ${mealTypes.join(", ")}.

For each meal return:
- id: unique url-safe slug
- name: meal name
- emoji: fitting emoji
- meal_type: one of ${mealTypes.join("/")}
- day: 1, 2, or 3
- ingredients_available: ingredients from their pantry this uses (with quantities)
- ingredients_needed: ingredients they need to buy (with quantities)
- match_score: ratio of available to total ingredients (0-1)
- steps: 5-7 concise cooking steps
- cook_time_minutes: number
- difficulty: "easy" | "medium" | "hard"

Rules:
- Vary the meals — don't repeat the same dish across days
- Breakfasts and snacks should be quick (under 15 min)
- Drinks can be simple (smoothie, juice, infused water)
- Use the available ingredients creatively across the 3 days
- Prioritize high match_score meals

Return ONLY valid JSON:
{
  "days": [
    {
      "day": 1,
      "meals": [
        { "id": "...", "name": "...", "emoji": "...", "meal_type": "breakfast", "day": 1, "ingredients_available": [{"name": "eggs", "quantity": "2"}], "ingredients_needed": [{"name": "butter", "quantity": "1 tbsp"}], "match_score": 0.8, "steps": ["Step 1", "Step 2"], "cook_time_minutes": 10, "difficulty": "easy" }
      ]
    }
  ]
}`;

    const result = await mistralChat(prompt);
    const parsed = JSON.parse(result);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allMeals = parsed.days.flatMap((d: any) => d.meals);
    const groceryMap = new Map<string, string>();
    for (const meal of allMeals) {
      for (const item of meal.ingredients_needed || []) {
        if (!groceryMap.has(item.name.toLowerCase())) {
          groceryMap.set(item.name.toLowerCase(), item.quantity);
        }
      }
    }

    return NextResponse.json({
      days: parsed.days,
      grocery_list: Array.from(groceryMap.entries()).map(([name, quantity]) => ({
        name,
        quantity,
      })),
    });
  } catch (err) {
    console.error("Plan error:", err);
    return NextResponse.json(
      { error: "Failed to generate meal plan" },
      { status: 500 }
    );
  }
}
