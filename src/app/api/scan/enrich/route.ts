import { NextRequest, NextResponse } from "next/server";
import { mistralVision } from "@/lib/mistral";

export async function POST(req: NextRequest) {
  try {
    const { image, name } = await req.json();

    if (!image || !name) {
      return NextResponse.json(
        { error: "Image and name are required" },
        { status: 400 }
      );
    }

    const result = await mistralVision(
      image,
      `The user has confirmed that this photo contains "${name}". Trust them — it IS in the photo.

1. Pick the single best food emoji for "${name}". Examples: watermelon = 🍉, cheese = 🧀, egg = 🥚, milk = 🥛, bread = 🍞. NEVER use ❌ or negative emojis.
2. Estimate the quantity of "${name}" visible. Be specific and always give a positive amount (e.g. "4 slices", "~8 oz", "2 cups", "1 bunch", "3 pieces"). NEVER return "0", "none", "not present", "not visible", or "unknown". If unsure, make your best guess — any reasonable estimate is better than "unknown".

Return ONLY valid JSON: { "emoji": "🍉", "quantity": "4 slices" }`
    );

    const parsed = JSON.parse(result);
    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Enrich error:", err);
    return NextResponse.json(
      { error: "Failed to enrich item" },
      { status: 500 }
    );
  }
}
