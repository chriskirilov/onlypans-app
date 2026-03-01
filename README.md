# 🍳 OnlyPans
### Your AI Sous Chef — Plan, Shop, Cook, Repeat.

> Built at the **Mistral Worldwide Hackathon — San Francisco Edition**  
> February 28th – March 1st, 2026 · Solo submission

---

## What is OnlyPans?

OnlyPans is a full-stack AI cooking assistant that closes the loop from "I have random stuff in my fridge" to "I just cooked a great meal" — entirely hands-free.

Most people waste food because they don't know what to make with what they have. OnlyPans solves this by turning a photo of your fridge into a personalized 3-day meal plan, ordering the missing groceries, and then coaching you through cooking with a voice AI chef named Ava.

---

## The Full Loop

```
📸 Scan fridge → 🧠 Identify ingredients → 🍽️ Generate meal plan
→ 🛒 Order missing items → 👨‍🍳 Cook with voice AI → ✅ Pantry auto-updates
```

Every step flows into the next. No manual input required.

---

## Features

### 1. 📸 Visual Fridge Scanner
- Upload or take a photo of your fridge
- **Pixtral 12B** identifies every ingredient with bounding boxes
- Labels render directly on the photo as frosted glass pills — positioned over each item
- Tap any unlabeled area to add missed ingredients — Pixtral estimates quantity from tap location
- Collision avoidance prevents labels from overlapping

### 2. 🍽️ 3-Day AI Meal Planner
- **Mistral Large** generates a full 3-day plan across Breakfast, Lunch, Snack, Dinner, and Drinks
- Each meal is scored by pantry match % — recipes using what you already have rank first
- Toggle meal categories on/off — plan regenerates instantly
- Shows exactly what you have vs. what you need to buy per recipe

### 3. 🛒 One-Tap Grocery Ordering
- Missing ingredients are aggregated across all planned meals
- Single Instacart deep link to order everything at once

### 4. 👨‍🍳 Cook Mode — Voice-First Kitchen Experience
- Full-screen dark UI built for dirty hands
- **ElevenLabs** custom British chef voice (Ava) reads each step aloud automatically
- **Web Speech API** for hands-free voice commands:
  - *"Next"* → advances to next step
  - *"Repeat"* → re-reads current step  
  - *"[Any question]"* → Mistral answers in context, Ava speaks the response
- Mid-cook Q&A: ask anything ("what does al dente mean?") — gets a contextual answer that bridges into the next step
- Progress bar shows how far through the recipe you are

### 5. 🥫 Living Pantry
- After cooking, hit Done → **Mistral** analyzes which ingredients were used
- Pantry updates automatically: `ok` → `low` → `depleted`
- Next meal plan generation reflects your updated pantry
- The loop closes — OnlyPans gets smarter every time you cook

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router), TypeScript, CSS Modules |
| Vision AI | Mistral **Pixtral 12B** — fridge photo → ingredients + bounding boxes |
| Language AI | Mistral **Large** — meal planning, recipe generation, cooking Q&A, pantry updates |
| Voice Output | **ElevenLabs** Turbo v2 — custom British chef voice |
| Voice Input | **Web Speech API** — hands-free browser-native recognition |
| Grocery | **Instacart** deep links — zero API key needed |
| State | localStorage — no database, works offline |
| Fonts | Playfair Display + DM Sans |

---

## Architecture

```
/src
  /app
    /page.tsx                  ← Home: fridge scan + pantry
    /plan/page.tsx             ← 3-day meal plan with toggles
    /cook/[id]/page.tsx        ← Cook Mode: voice-driven dark UI
    /api
      /scan/route.ts           ← Pixtral: photo → ingredients + bboxes
      /scan/estimate/route.ts  ← Pixtral: tap location → ingredient estimate
      /plan/route.ts           ← Mistral: ingredients → 3-day meal plan
      /cook/route.ts           ← Mistral: voice Q&A mid-cook
      /tts/route.ts            ← ElevenLabs proxy → audio/mpeg
      /pantry/route.ts         ← Mistral: post-cook pantry depletion
  /lib
    /mistral.ts                ← Mistral + Pixtral client
    /elevenlabs.ts             ← TTS utility
    /storage.ts                ← localStorage helpers
  /types
    /index.ts                  ← Shared TypeScript types
```

---

## Mistral Models Used

- **Pixtral 12B** (`pixtral-12b-2409`) — multimodal vision for fridge scanning and ingredient estimation
- **Mistral Large** (`mistral-large-latest`) — all text generation: meal planning, cooking assistance, pantry updates

---

## Setup

```bash
# Install dependencies
npm install

# Configure environment
cp .env.local.example .env.local
```

Fill in `.env.local`:
```
MISTRAL_API_KEY=your_key_here
ELEVENLABS_API_KEY=your_key_here
ELEVENLABS_VOICE_ID=your_voice_id_here
```

**ElevenLabs Voice Setup:**
1. Go to ElevenLabs → Voice Design
2. Describe: *"British male, authoritative but warm, experienced professional chef"*
3. Generate, save, copy the voice ID into `.env.local`

```bash
# Run locally
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in **Chrome** (required for Web Speech API).

---

## Demo Flow

1. **Scan** — photograph your fridge, confirm detected ingredients
2. **Plan** — tap "What can I make?" → 3-day meal plan generates
3. **Shop** — tap Instacart to order missing items
4. **Cook** — tap a recipe → Ava guides you step by step
5. **Ask** — say "what does al dente mean?" mid-cook → Ava answers
6. **Done** — tap ✓ → pantry auto-updates, loop repeats

---

## Prize Tracks

- **Track 01: Anything Goes** — complete end-to-end AI product using Mistral API
- **ElevenLabs: Best Voice Use Case** — hands-free Cook Mode with contextual voice Q&A

---

## Built By

**Exalia** — Founder & CEO of OM  
Solo submission · Mistral Worldwide Hackathon SF · March 1, 2026
