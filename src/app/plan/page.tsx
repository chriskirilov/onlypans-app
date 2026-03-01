"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getActivePlan, setActivePlan, getPantry, setPantry } from "@/lib/storage";
import { MealType, Recipe } from "@/types";
import TabNav from "@/components/TabNav";
import styles from "./plan.module.css";

const MEAL_TYPES: { type: MealType; label: string; emoji: string }[] = [
  { type: "breakfast", label: "Breakfast", emoji: "🌅" },
  { type: "lunch", label: "Lunch", emoji: "☀️" },
  { type: "snack", label: "Snack", emoji: "🍎" },
  { type: "dinner", label: "Dinner", emoji: "🌙" },
  { type: "drink", label: "Drink", emoji: "🥤" },
];

const DAY_LABELS = ["", "Monday", "Tuesday", "Wednesday"];

const INGREDIENT_EMOJIS: Record<string, string> = {
  butter: "🧈", egg: "🥚", eggs: "🥚", milk: "🥛", cheese: "🧀",
  cream: "🥛", yogurt: "🥛", bread: "🍞", flour: "🌾", rice: "🍚",
  pasta: "🍝", noodles: "🍜", oil: "🫒", "olive oil": "🫒",
  salt: "🧂", pepper: "🌶️", sugar: "🍬", honey: "🍯",
  garlic: "🧄", onion: "🧅", tomato: "🍅", tomatoes: "🍅",
  potato: "🥔", potatoes: "🥔", carrot: "🥕", carrots: "🥕",
  corn: "🌽", broccoli: "🥦", lettuce: "🥬", spinach: "🥬",
  avocado: "🥑", cucumber: "🥒", mushroom: "🍄", mushrooms: "🍄",
  lemon: "🍋", lime: "🍋", orange: "🍊", apple: "🍎",
  banana: "🍌", strawberry: "🍓", strawberries: "🍓", grape: "🍇",
  grapes: "🍇", watermelon: "🍉", peach: "🍑", pineapple: "🍍",
  coconut: "🥥", mango: "🥭", cherry: "🍒", cherries: "🍒",
  blueberry: "🫐", blueberries: "🫐",
  chicken: "🍗", beef: "🥩", steak: "🥩", pork: "🥩", bacon: "🥓",
  fish: "🐟", salmon: "🐟", shrimp: "🦐", crab: "🦀",
  sausage: "🌭", ham: "🍖", turkey: "🦃",
  tofu: "🫘", beans: "🫘", lentils: "🫘", chickpeas: "🫘",
  soy: "🫘", "soy sauce": "🥫", vinegar: "🫗",
  water: "💧", juice: "🧃", wine: "🍷", beer: "🍺", coffee: "☕", tea: "🍵",
  chocolate: "🍫", ice: "🧊", ginger: "🫚",
  herbs: "🌿", basil: "🌿", cilantro: "🌿", parsley: "🌿", mint: "🌿",
  thyme: "🌿", rosemary: "🌿", dill: "🌿", oregano: "🌿",
  cinnamon: "✨", cumin: "✨", paprika: "✨", nutmeg: "✨",
  ketchup: "🍅", mustard: "🟡", mayo: "🥄", mayonnaise: "🥄",
  jam: "🍓", "peanut butter": "🥜", peanuts: "🥜", nuts: "🥜",
  almonds: "🥜", walnuts: "🥜", "maple syrup": "🍁",
};

function getIngredientEmoji(name: string): string {
  const lower = name.toLowerCase().trim();
  if (INGREDIENT_EMOJIS[lower]) return INGREDIENT_EMOJIS[lower];
  for (const [key, emoji] of Object.entries(INGREDIENT_EMOJIS)) {
    if (lower.includes(key) || key.includes(lower)) return emoji;
  }
  return "🍽️";
}

export default function PlanPage() {
  const router = useRouter();
  const [planData, setPlanData] = useState<{
    days: { day: number; meals: Recipe[] }[];
  } | null>(null);
  const [activeMealTypes, setActiveMealTypes] = useState<MealType[]>([
    "breakfast",
    "lunch",
    "snack",
    "dinner",
    "drink",
  ]);
  const [generating, setGenerating] = useState(false);
  const [groceryList, setGroceryList] = useState<
    { name: string; quantity: string }[]
  >([]);
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [orderConfirm, setOrderConfirm] = useState(false);
  const [orderedItems, setOrderedItems] = useState<{ name: string; quantity: string }[]>([]);

  useEffect(() => {
    const existing = getActivePlan();
    if (existing && existing.days) {
      setPlanData(existing);
      setGroceryList(existing.grocery_list || []);
    } else {
      router.push("/");
    }
  }, [router]);

  const toggleMealType = (type: MealType) => {
    const updated = activeMealTypes.includes(type)
      ? activeMealTypes.filter((t) => t !== type)
      : [...activeMealTypes, type];

    if (updated.length === 0) return;
    setActiveMealTypes(updated);
  };

  const regeneratePlan = async (mealTypes: MealType[]) => {
    setGenerating(true);
    const pantry = getPantry()
      .filter((i) => i.status !== "depleted")
      .map((i) => i.ingredient);

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients: pantry, activeMealTypes: mealTypes }),
      });
      const data = await res.json();
      setPlanData(data);
      setGroceryList(data.grocery_list || []);
      setActivePlan(data);
    } finally {
      setGenerating(false);
    }
  };

  const markAsOwned = useCallback((item: { name: string; quantity: string }) => {
    const pantry = getPantry();
    const exists = pantry.some(
      (p) => p.ingredient.toLowerCase() === item.name.toLowerCase()
    );
    if (!exists) {
      const updated = [
        ...pantry,
        {
          ingredient: item.name,
          emoji: getIngredientEmoji(item.name),
          quantity: item.quantity || "1",
          status: "ok" as const,
        },
      ];
      setPantry(updated);
    }
    setCheckedItems((prev) => {
      const next = new Set(prev);
      next.add(item.name);
      return next;
    });

    setPlanData((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        days: prev.days.map((day) => ({
          ...day,
          meals: day.meals.map((meal) => {
            const moving = meal.ingredients_needed.filter(
              (ing) => ing.name.toLowerCase() === item.name.toLowerCase()
            );
            if (moving.length === 0) return meal;
            return {
              ...meal,
              ingredients_available: [...meal.ingredients_available, ...moving],
              ingredients_needed: meal.ingredients_needed.filter(
                (ing) => ing.name.toLowerCase() !== item.name.toLowerCase()
              ),
            };
          }),
        })),
      };
      setActivePlan(updated);
      return updated;
    });

    setGroceryList((prev) =>
      prev.filter((g) => g.name.toLowerCase() !== item.name.toLowerCase())
    );

    setToast(`${item.name} added to pantry`);
    setTimeout(() => setToast(null), 2000);
  }, []);

  const uncheckedGroceries = groceryList.filter(
    (item) => !checkedItems.has(item.name)
  );

  if (!planData) return null;

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.logo}>
          <span className={styles.logoEmoji}>🍳</span>
          OnlyPans
        </h1>
        <p className={styles.tagline}>Your AI sous chef</p>
      </header>

      <TabNav />

      <div className={styles.toggleRow}>
        {MEAL_TYPES.map(({ type, label, emoji }) => (
          <button
            key={type}
            className={`${styles.toggleBtn} ${activeMealTypes.includes(type) ? styles.toggleActive : ""}`}
            onClick={() => toggleMealType(type)}
            disabled={generating}
          >
            <span>{emoji}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      {generating && (
        <div className={styles.regenerating}>
          <div className={styles.spinner} />
          <span>Replanning...</span>
        </div>
      )}

      {!generating &&
        planData.days.map(({ day, meals }) => (
          <section key={day} className={styles.daySection}>
            <h2 className={styles.dayLabel}>
              Day {day} — {DAY_LABELS[day]}
            </h2>

            {MEAL_TYPES.filter((mt) => activeMealTypes.includes(mt.type)).map(
              ({ type, label, emoji: mealEmoji }) => {
                const meal = meals.find((m) => m.meal_type === type);
                if (!meal) return null;
                return (
                  <div key={type} className={styles.mealCard}>
                    <div className={styles.mealTypeLabel}>
                      {mealEmoji} {label}
                    </div>
                    <div className={styles.mealTop}>
                      <span className={styles.mealEmoji}>{meal.emoji}</span>
                      <div className={styles.mealMeta}>
                        <h3 className={styles.mealName}>{meal.name}</h3>
                        <div className={styles.mealTags}>
                          <span
                            className={`${styles.difficultyTag} ${meal.difficulty === "medium" ? styles.difficultyMedium : meal.difficulty === "hard" ? styles.difficultyHard : ""}`}
                          >
                            {meal.difficulty}
                          </span>
                          <span className={styles.timeTag}>
                            ⏱ {meal.cook_time_minutes} min
                          </span>
                          <span className={styles.matchTag}>
                            {meal.ingredients_available.length}/{meal.ingredients_available.length + meal.ingredients_needed.length} ingredients
                          </span>
                        </div>
                      </div>
                    </div>

                    {meal.ingredients_needed.length > 0 && (
                      <div className={styles.needsLine}>
                        <span className={styles.needsLabel}>Missing:</span>
                        <div className={styles.needsChips}>
                          {meal.ingredients_needed.map((ing) => (
                            <button
                              key={ing.name}
                              className={styles.needsChip}
                              onClick={(e) => {
                                e.stopPropagation();
                                markAsOwned(ing);
                              }}
                              title="Tap to add to pantry"
                            >
                              {ing.name}
                              <span className={styles.needsChipPlus}>+</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      className={styles.cookButton}
                      disabled={meal.ingredients_needed.length > 0}
                      onClick={() => router.push(`/cook/${meal.id}`)}
                    >
                      {meal.ingredients_needed.length > 0
                        ? `Missing ${meal.ingredients_needed.length} ingredient${meal.ingredients_needed.length !== 1 ? "s" : ""}`
                        : "Cook →"}
                    </button>
                  </div>
                );
              }
            )}
          </section>
        ))}

      {groceryList.length > 0 && !generating && (
        <div className={styles.grocerySection}>
          <p className={styles.groceryTitle}>
            🛒 {uncheckedGroceries.length} item{uncheckedGroceries.length !== 1 ? "s" : ""} to buy for the full plan
          </p>
          <div className={styles.groceryList}>
            {groceryList.map((item) => {
              const isChecked = checkedItems.has(item.name);
              return (
                <div
                  key={item.name}
                  className={`${styles.groceryItem} ${isChecked ? styles.groceryItemChecked : ""}`}
                >
                  <div className={styles.groceryItemLeft}>
                    <span className={styles.groceryItemName}>{item.name}</span>
                    <span className={styles.groceryItemQty}>{item.quantity}</span>
                  </div>
                  {isChecked ? (
                    <span className={styles.ownedBadge}>In pantry ✓</span>
                  ) : (
                    <button
                      className={styles.checkBtn}
                      onClick={() => markAsOwned(item)}
                      aria-label={`Mark ${item.name} as owned`}
                    >
                      ✓
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {uncheckedGroceries.length > 0 && (
            <button
              className={styles.instacartButton}
              onClick={() => {
                setOrderedItems([...uncheckedGroceries]);
                setOrderConfirm(true);
              }}
            >
              🛒 Order {uncheckedGroceries.length} item{uncheckedGroceries.length !== 1 ? "s" : ""} on Instacart
            </button>
          )}
        </div>
      )}

      {orderConfirm && (
        <div className={styles.orderBackdrop} onClick={() => setOrderConfirm(false)}>
          <div className={styles.orderCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.orderCheckmark}>✓</div>
            <h2 className={styles.orderTitle}>Order placed!</h2>
            <p className={styles.orderSubtitle}>
              {orderedItems.length} item{orderedItems.length !== 1 ? "s" : ""} from Whole Foods via Instacart
            </p>

            <div className={styles.orderDetails}>
              <div className={styles.orderRow}>
                <span className={styles.orderLabel}>Store</span>
                <span className={styles.orderValue}>Whole Foods Market</span>
              </div>
              <div className={styles.orderRow}>
                <span className={styles.orderLabel}>Delivery to</span>
                <span className={styles.orderValue}>2030 Clay St, Apt 3</span>
              </div>
              <div className={styles.orderRow}>
                <span className={styles.orderLabel}>Payment</span>
                <span className={styles.orderValue}>Card ending *4931</span>
              </div>
              <div className={styles.orderRow}>
                <span className={styles.orderLabel}>Estimated arrival</span>
                <span className={styles.orderValue}>Today, {new Date(Date.now() + 75 * 60000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} – {new Date(Date.now() + 105 * 60000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
              </div>
              <div className={styles.orderRow}>
                <span className={styles.orderLabel}>Total</span>
                <span className={styles.orderValue}>${(orderedItems.length * 4.29 + 3.99).toFixed(2)}</span>
              </div>
            </div>

            <div className={styles.orderItems}>
              {orderedItems.map((item) => (
                <span key={item.name} className={styles.orderItemChip}>
                  {item.name} · {item.quantity}
                </span>
              ))}
            </div>

            <div className={styles.orderActions}>
              <button
                className={styles.orderChangeBtn}
                onClick={() => setOrderConfirm(false)}
              >
                Make changes
              </button>
              <button
                className={styles.orderDoneBtn}
                onClick={() => {
                  orderedItems.forEach((item) => markAsOwned(item));
                  setOrderConfirm(false);
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={styles.toast}>{toast}</div>}
    </main>
  );
}
