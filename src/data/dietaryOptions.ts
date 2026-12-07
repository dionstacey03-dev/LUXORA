import type { DietaryTag } from '../types/luxora.ts';

export interface DietaryOptionInfo {
  tag: DietaryTag;
  shortLabel: string;
  description: string;
}

export const DIETARY_OPTIONS: DietaryOptionInfo[] = [
  {
    tag: 'Gluten-Free',
    shortLabel: 'Gluten-Free',
    description: 'Prepared without wheat, barley, rye, or gluten-thickened sauces.',
  },
  {
    tag: 'Vegan',
    shortLabel: 'Vegan',
    description: '100% plant-based dishes free from meat, fish, dairy, eggs, and honey.',
  },
  {
    tag: 'Halal',
    shortLabel: 'Halal',
    description: 'Certified Halal meats and strictly non-alcoholic kitchen preparation.',
  },
  {
    tag: 'Vegetarian',
    shortLabel: 'Vegetarian',
    description: 'Meat-free and seafood-free dishes crafted with garden produce and dairy.',
  },
  {
    tag: 'Dairy-Free',
    shortLabel: 'Dairy-Free',
    description: 'Crafted without milk, butter, cream, ghee, or aged cheeses.',
  },
  {
    tag: 'Seafood',
    shortLabel: 'Seafood',
    description: 'Ocean, reef, and Ceylon lagoon seafood specialties.',
  },
];

export const VALID_DIETARY_TAGS = new Set<DietaryTag>(DIETARY_OPTIONS.map((o) => o.tag));

export function sanitizeDietaryTags(input: unknown): DietaryTag[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<DietaryTag>();
  for (const item of input) {
    if (typeof item === 'string' && VALID_DIETARY_TAGS.has(item as DietaryTag)) {
      seen.add(item as DietaryTag);
    }
  }
  return Array.from(seen);
}

export function matchesDietaryRestrictions(
  dishDietary: DietaryTag[],
  restrictions: DietaryTag[]
): boolean {
  if (restrictions.length === 0) return true;
  return restrictions.every((tag) => dishDietary.includes(tag));
}
