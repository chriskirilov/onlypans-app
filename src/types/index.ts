export type PantryStatus = "ok" | "low" | "depleted";

export interface PantryItem {
  ingredient: string;
  emoji: string;
  quantity: string;
  status: PantryStatus;
}

export interface RecipeIngredient {
  name: string;
  quantity: string;
}

export type MealType = "breakfast" | "lunch" | "snack" | "dinner" | "drink";

export interface Recipe {
  id: string;
  name: string;
  emoji: string;
  meal_type: MealType;
  day: number;
  ingredients_available: RecipeIngredient[];
  ingredients_needed: RecipeIngredient[];
  steps: string[];
  cook_time_minutes: number;
  difficulty: "easy" | "medium" | "hard";
  match_score: number;
}

export interface MealPlan {
  days: { day: number; meals: Recipe[] }[];
  grocery_list: RecipeIngredient[];
}

export interface CookChatResponse {
  response: string;
  next_step: number | null;
}
