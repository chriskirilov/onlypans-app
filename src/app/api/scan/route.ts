import { NextRequest, NextResponse } from "next/server";
import { mistralVision } from "@/lib/mistral";

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json();

    if (!image) {
      return NextResponse.json(
        { error: "No image provided" },
        { status: 400 }
      );
    }

    const result = await mistralVision(
      image,
      `Analyze this fridge photo carefully. Identify every food ingredient you can see.

Rules:
- bbox must be [x_center_percent, y_center_percent, width_percent, height_percent] where the CENTER point sits directly on top of the item itself. Be precise — labels are rendered on screen exactly where you place them. If eggs are on the bottom shelf, y_center should be ~85, not ~65.
- Name must be SHORT — 2 words maximum. No qualifiers, no "or", no "possibly", no parentheticals. "pickles or pickled vegetables" → "pickles". "yogurt or dairy product" → "yogurt". "blue bottles (unknown liquid)" → "blue bottles".
- Each unique ingredient appears ONCE only. Largest/most visible instance wins.
- Do not skip items just because they're partially obscured — if you can identify it, include it.
- Common fridge items to look carefully for: olive oil (yellow-green liquid in bottle), condiments, sauces, dairy, leftovers in containers.

CRITICAL ACCURACY RULES:
- Only label an item if you can clearly identify it with high confidence.
- Do NOT guess the contents of opaque containers, jars, or bottles — if you cannot read the label or clearly see what's inside, skip it entirely.
- Do NOT label "dressing", "sauce", "condiment", or any generic container label unless you can actually read the text on the label or clearly see the contents.
- Olive oil has a very specific yellow-green color in a clear bottle — only label it if you can actually see that.
- When in doubt, leave it out — false positives are worse than missing items.
- NEVER label generic containers by their color or material ("red container", "green container", "clear container", "plastic container"). If you cannot identify the actual food inside a container, skip it entirely. Only label what's IN the container if it's clearly visible through the lid or sides.
- For items that span a large area (like a full shelf of lettuce), place the bbox CENTER at the visual middle of that item — not the bottom edge. Lettuce filling a drawer should have y_center at the middle of the drawer, not the bottom.
- Do NOT confuse red tomatoes for red peppers. If you see round, smooth red objects they are almost certainly tomatoes. Only label "red peppers" if you can clearly see the elongated pepper shape with a stem.

Return ONLY valid JSON:
{
  "ingredients": [
    {
      "name": "olive oil",
      "quantity": "~10 oz",
      "emoji": "🫒",
      "bbox": [22, 48, 12, 18]
    }
  ]
}`
    );

    const parsed = JSON.parse(result);
    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Scan error:", err);
    return NextResponse.json(
      { error: "Failed to scan image" },
      { status: 500 }
    );
  }
}
