type MeasureKind = "count" | "weight" | "volume";

interface UnitDef {
  kind: MeasureKind;
  step: number;
  /** grams per 1 of this unit — used for secondary weight display */
  grams?: number;
  /** milliliters per 1 of this unit — used for secondary volume display */
  ml?: number;
  canonical: string;
}

const UNIT_TABLE: Record<string, UnitDef> = {
  // Count
  "": { kind: "count", step: 1, canonical: "" },
  egg: { kind: "count", step: 1, grams: 50, canonical: "egg" },
  eggs: { kind: "count", step: 1, grams: 50, canonical: "eggs" },
  slice: { kind: "count", step: 1, grams: 30, canonical: "slice" },
  slices: { kind: "count", step: 1, grams: 30, canonical: "slices" },
  stick: { kind: "count", step: 1, grams: 113, canonical: "stick" },
  sticks: { kind: "count", step: 1, grams: 113, canonical: "sticks" },
  clove: { kind: "count", step: 1, grams: 5, canonical: "clove" },
  cloves: { kind: "count", step: 1, grams: 5, canonical: "cloves" },
  head: { kind: "count", step: 1, grams: 400, canonical: "head" },
  heads: { kind: "count", step: 1, grams: 400, canonical: "heads" },
  bunch: { kind: "count", step: 1, grams: 150, canonical: "bunch" },
  bunches: { kind: "count", step: 1, grams: 150, canonical: "bunches" },
  piece: { kind: "count", step: 1, canonical: "piece" },
  pieces: { kind: "count", step: 1, canonical: "pieces" },
  breast: { kind: "count", step: 1, grams: 175, canonical: "breast" },
  breasts: { kind: "count", step: 1, grams: 175, canonical: "breasts" },
  fillet: { kind: "count", step: 1, grams: 170, canonical: "fillet" },
  fillets: { kind: "count", step: 1, grams: 170, canonical: "fillets" },
  can: { kind: "count", step: 1, ml: 400, canonical: "can" },
  cans: { kind: "count", step: 1, ml: 400, canonical: "cans" },
  bottle: { kind: "count", step: 1, ml: 750, canonical: "bottle" },
  bottles: { kind: "count", step: 1, ml: 750, canonical: "bottles" },
  bag: { kind: "count", step: 1, canonical: "bag" },
  bags: { kind: "count", step: 1, canonical: "bags" },
  box: { kind: "count", step: 1, canonical: "box" },
  boxes: { kind: "count", step: 1, canonical: "boxes" },
  loaf: { kind: "count", step: 1, grams: 450, canonical: "loaf" },
  loaves: { kind: "count", step: 1, grams: 450, canonical: "loaves" },
  block: { kind: "count", step: 1, grams: 225, canonical: "block" },

  // Weight
  oz: { kind: "weight", step: 1, grams: 28.35, canonical: "oz" },
  lb: { kind: "weight", step: 0.25, grams: 453.6, canonical: "lb" },
  lbs: { kind: "weight", step: 0.25, grams: 453.6, canonical: "lb" },
  g: { kind: "weight", step: 50, canonical: "g" },
  kg: { kind: "weight", step: 0.25, grams: 1000, canonical: "kg" },

  // Volume
  cup: { kind: "volume", step: 0.25, ml: 237, canonical: "cup" },
  cups: { kind: "volume", step: 0.25, ml: 237, canonical: "cups" },
  tbsp: { kind: "volume", step: 1, ml: 15, canonical: "tbsp" },
  tsp: { kind: "volume", step: 0.5, ml: 5, canonical: "tsp" },
  ml: { kind: "volume", step: 50, canonical: "ml" },
  l: { kind: "volume", step: 0.25, ml: 1000, canonical: "L" },
  liter: { kind: "volume", step: 0.25, ml: 1000, canonical: "L" },
  liters: { kind: "volume", step: 0.25, ml: 1000, canonical: "L" },
  gallon: { kind: "volume", step: 0.25, ml: 3785, canonical: "gal" },
  gallons: { kind: "volume", step: 0.25, ml: 3785, canonical: "gal" },
  gal: { kind: "volume", step: 0.25, ml: 3785, canonical: "gal" },
  quart: { kind: "volume", step: 0.5, ml: 946, canonical: "qt" },
  qt: { kind: "volume", step: 0.5, ml: 946, canonical: "qt" },
  pint: { kind: "volume", step: 0.5, ml: 473, canonical: "pt" },
  pt: { kind: "volume", step: 0.5, ml: 473, canonical: "pt" },
  "fl oz": { kind: "volume", step: 1, ml: 30, canonical: "fl oz" },
};

export interface ParsedQuantity {
  num: number;
  unit: string;
  kind: MeasureKind;
  step: number;
  gramsPerUnit: number | null;
  mlPerUnit: number | null;
}

export function parseQuantity(raw: string): ParsedQuantity {
  const trimmed = raw.trim();
  const match = trimmed.match(/^([\d.\/]+)\s*(.*)/);
  let num = 1;
  let unitRaw = trimmed;

  if (match) {
    if (match[1].includes("/")) {
      const [a, b] = match[1].split("/");
      num = parseFloat(a) / parseFloat(b) || 1;
    } else {
      num = parseFloat(match[1]) || 1;
    }
    unitRaw = match[2].trim();
  }

  const lookupKey = unitRaw.toLowerCase().replace(/\.$/, "");
  const def = UNIT_TABLE[lookupKey];

  if (def) {
    return {
      num,
      unit: unitRaw || def.canonical,
      kind: def.kind,
      step: def.step,
      gramsPerUnit: def.grams ?? null,
      mlPerUnit: def.ml ?? null,
    };
  }

  return {
    num,
    unit: unitRaw,
    kind: "count",
    step: 1,
    gramsPerUnit: null,
    mlPerUnit: null,
  };
}

export function formatSecondary(
  num: number,
  parsed: ParsedQuantity
): string | null {
  if (parsed.gramsPerUnit) {
    const totalG = num * parsed.gramsPerUnit;
    if (totalG >= 1000) return `~${(totalG / 1000).toFixed(1)} kg`;
    return `~${Math.round(totalG)} g`;
  }
  if (parsed.mlPerUnit && parsed.kind !== "volume") {
    const totalMl = num * parsed.mlPerUnit;
    if (totalMl >= 1000) return `~${(totalMl / 1000).toFixed(1)} L`;
    return `~${Math.round(totalMl)} ml`;
  }
  if (parsed.kind === "weight" && parsed.unit !== "g") {
    const def = UNIT_TABLE[parsed.unit.toLowerCase()];
    if (def?.grams) {
      const totalG = num * def.grams;
      if (totalG >= 1000) return `~${(totalG / 1000).toFixed(1)} kg`;
      return `~${Math.round(totalG)} g`;
    }
  }
  return null;
}

export function formatNum(n: number): string {
  if (Number.isInteger(n)) return n.toString();
  if (Math.abs(n - 0.25) < 0.001) return "¼";
  if (Math.abs(n - 0.5) < 0.001) return "½";
  if (Math.abs(n - 0.75) < 0.001) return "¾";
  if (Math.abs(n - 1.25) < 0.001) return "1¼";
  if (Math.abs(n - 1.5) < 0.001) return "1½";
  if (Math.abs(n - 1.75) < 0.001) return "1¾";
  if (Math.abs(n - 2.25) < 0.001) return "2¼";
  if (Math.abs(n - 2.5) < 0.001) return "2½";
  if (Math.abs(n - 2.75) < 0.001) return "2¾";
  const whole = Math.floor(n);
  const frac = n - whole;
  if (Math.abs(frac - 0.25) < 0.001) return `${whole}¼`;
  if (Math.abs(frac - 0.5) < 0.001) return `${whole}½`;
  if (Math.abs(frac - 0.75) < 0.001) return `${whole}¾`;
  return n % 1 === 0 ? n.toString() : n.toFixed(1);
}
