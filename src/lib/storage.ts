import { PantryItem } from "@/types";

const PANTRY_KEY = "onlypans_pantry";
const PLAN_KEY = "onlypans_plan";

export function getPantry(): PantryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PANTRY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function setPantry(items: PantryItem[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PANTRY_KEY, JSON.stringify(items));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getActivePlan(): any {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function setActivePlan(plan: any): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
}
