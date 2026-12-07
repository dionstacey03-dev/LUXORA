import type { DishNutrition, MenuItem } from '../types/luxora.ts';

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function includesAny(haystack: string, keywords: string[]): boolean {
  return keywords.some((kw) => haystack.includes(kw));
}

/**
 * Derives an ingredient- and category-calibrated nutrition profile directly
 * from the existing MenuItem structure so calories always match Atwater macro math.
 */
export function computeDishNutrition(dish: MenuItem): DishNutrition {
  if (dish.nutrition) {
    return dish.nutrition;
  }

  const hay = `${dish.name} ${dish.description} ${dish.ingredients.join(' ')} ${dish.allergens.join(' ')}`.toLowerCase();
  const jitter = (hashString(dish.id) % 5) - 2; // deterministic -2..+2g variance

  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fiber = 0;
  let servingLabel = 'Per Plate (~360g)';

  switch (dish.category) {
    case 'hot_drinks': {
      servingLabel = 'Per Cup (240ml)';
      const hasMilkOrChoc = includesAny(hay, ['milk', 'latte', 'cappuccino', 'chocolate', 'cocoa', 'cream', 'chai', 'matcha']);
      const hasSweetener = includesAny(hay, ['honey', 'kithul', 'syrup', 'sugar', 'caramel']);
      protein = hasMilkOrChoc ? 6 : 0;
      carbs = (hasMilkOrChoc ? 11 : 1) + (hasSweetener ? 8 : 0);
      fat = hasMilkOrChoc ? (dish.dietary.includes('Vegan') ? 3 : 6) : 0;
      fiber = includesAny(hay, ['cocoa', 'matcha']) ? 2 : 0;
      break;
    }

    case 'cold_drinks':
    case 'fresh_juices':
    case 'mocktails':
    case 'signature_beverages': {
      servingLabel = 'Per Glass (300ml)';
      const isCoffeeOrTea = includesAny(hay, ['espresso', 'cold brew', 'tea', 'tonic', 'soda', 'sparkling']);
      const isCreamyOrMilk = includesAny(hay, ['coconut milk', 'cream', 'falooda', 'avocado', 'lassi', 'yogurt', 'ice cream']);
      const isFruity = includesAny(hay, ['mango', 'passion', 'pineapple', 'watermelon', 'lime', 'peach', 'berry', 'lychee', 'juice']);
      protein = isCreamyOrMilk ? 4 : isFruity ? 1 : 0;
      carbs = (isCreamyOrMilk ? 28 : isFruity ? 24 : isCoffeeOrTea ? 12 : 18) + Math.max(0, jitter);
      fat = isCreamyOrMilk ? 7 : 0;
      fiber = isFruity ? 2 : 0;
      break;
    }

    case 'desserts': {
      servingLabel = 'Per Dessert (~190g)';
      const isRichChocCream = includesAny(hay, ['chocolate', 'fondant', 'tiramisu', 'mascarpone', 'cheesecake', 'cream', 'caramel', 'coconut']);
      const isFruitOrSorbet = includesAny(hay, ['sorbet', 'fruit', 'mango', 'berry', 'gelato']) && !isRichChocCream;
      protein = isRichChocCream ? 7 : 3;
      carbs = (isRichChocCream ? 44 : isFruitOrSorbet ? 36 : 40) + jitter;
      fat = (isRichChocCream ? 22 : isFruitOrSorbet ? 6 : 14) + (jitter > 0 ? 1 : 0);
      fiber = includesAny(hay, ['chocolate', 'cocoa', 'berry', 'almond', 'pistachio', 'coconut']) ? 3 : 1;
      break;
    }

    case 'short_eats':
    case 'bakery': {
      servingLabel = 'Per Pastry / Portion (~180g)';
      const hasMeatOrFish = includesAny(hay, ['chicken', 'lamb', 'beef', 'fish', 'mackerel', 'tuna', 'prawn', 'mutton', 'crab', 'egg']);
      const hasCheeseOrButter = includesAny(hay, ['butter', 'cheese', 'croissant', 'puff', 'pastry', 'brioche', 'cream']);
      protein = (hasMeatOrFish ? 15 : 7) + (jitter > 0 ? 1 : 0);
      carbs = (hasCheeseOrButter ? 34 : 30) + jitter;
      fat = (hasCheeseOrButter ? 18 : 13) + (jitter > 0 ? 1 : 0);
      fiber = 3;
      break;
    }

    case 'food':
    default: {
      const isSoupOrSalad = includesAny(hay, ['soup', 'broth', 'tom yum', 'salad', 'carpaccio', 'ceviche', 'tataki', 'sashimi']);
      const hasRedMeat = includesAny(hay, ['wagyu', 'beef', 'steak', 'lamb', 'rib', 'duck', 'venison', 'pork']);
      const hasPoultry = includesAny(hay, ['chicken', 'turkey', 'quail']);
      const hasSeafood = dish.dietary.includes('Seafood') || includesAny(hay, ['prawn', 'crab', 'salmon', 'tuna', 'lobster', 'snapper', 'fish', 'sole', 'scallop', 'cuttlefish', 'seafood']);
      const hasEggOrLegume = includesAny(hay, ['egg', 'dhal', 'lentil', 'chickpea', 'tofu', 'paneer', 'edamame', 'burrata', 'mozzarella']);
      const hasStarchBase = includesAny(hay, ['rice', 'risotto', 'pasta', 'fettuccine', 'spaghetti', 'noodle', 'kottu', 'roti', 'biryani', 'pizza', 'sourdough', 'taco', 'hopper', 'gnocchi', 'ramen', 'pad thai', 'bibimbap', 'mandi', 'bun', 'naan']);
      const hasRichFat = includesAny(hay, ['wagyu', 'butter', 'cream', 'truffle', 'coconut milk', 'ghee', 'cheese', 'burrata', 'cashew', 'avocado', 'sesame', 'olive oil', 'mayo']);
      const hasHighFiberVeg = includesAny(hay, ['lentil', 'dhal', 'gotukola', 'chickpea', 'spinach', 'kale', 'broccoli', 'mushroom', 'beans', 'brinjal', 'quinoa', 'plantain', 'peppers', 'vegetable']);

      servingLabel = isSoupOrSalad ? 'Per Bowl / Plate (~290g)' : 'Per Entrée (~380g)';

      // Protein
      if (hasRedMeat) protein = 40;
      else if (hasSeafood) protein = isSoupOrSalad ? 24 : 34;
      else if (hasPoultry) protein = 35;
      else if (hasEggOrLegume) protein = 19;
      else protein = 13;
      protein = Math.max(8, protein + jitter);

      // Carbs
      if (hasStarchBase) carbs = 54 + jitter * 2;
      else if (isSoupOrSalad) carbs = 16 + jitter;
      else carbs = 20 + jitter;
      carbs = Math.max(6, carbs);

      // Fat
      if (hasRedMeat && hasRichFat) fat = 30;
      else if (hasRichFat) fat = isSoupOrSalad ? 15 : 22;
      else if (hasRedMeat) fat = 24;
      else if (hasSeafood) fat = 13;
      else fat = 14;
      fat = Math.max(5, fat + (jitter > 0 ? 1 : 0));

      // Fiber
      fiber = (hasHighFiberVeg ? 7 : 3) + (hasStarchBase && includesAny(hay, ['red rice', 'whole', 'sourdough']) ? 2 : 0);
      break;
    }
  }

  const rawCalories = protein * 4 + carbs * 4 + fat * 9;
  const calories = Math.max(5, Math.round(rawCalories / 5) * 5);

  return {
    calories,
    proteinGrams: protein,
    carbsGrams: carbs,
    fatGrams: fat,
    fiberGrams: fiber,
    servingLabel,
  };
}
