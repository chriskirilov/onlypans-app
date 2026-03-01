import { Mistral } from "@mistralai/mistralai";

export const mistral = new Mistral({ apiKey: process.env.MISTRAL_API_KEY! });

export async function mistralChat(
  prompt: string,
  systemPrompt?: string
): Promise<string> {
  const messages: { role: "system" | "user"; content: string }[] = [];
  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }
  messages.push({ role: "user", content: prompt });

  const res = await mistral.chat.complete({
    model: "mistral-large-latest",
    messages,
    responseFormat: { type: "json_object" },
  });

  return res.choices?.[0]?.message?.content as string ?? "{}";
}

export async function mistralVision(
  base64Image: string,
  prompt: string
): Promise<string> {
  const imageUrl = base64Image.startsWith("data:")
    ? base64Image
    : `data:image/jpeg;base64,${base64Image}`;

  const res = await mistral.chat.complete({
    model: "pixtral-12b-2409",
    messages: [
      {
        role: "user",
        content: [
          { type: "image_url", imageUrl: imageUrl },
          { type: "text", text: prompt },
        ],
      },
    ],
    responseFormat: { type: "json_object" },
  });

  return res.choices?.[0]?.message?.content as string ?? "{}";
}
