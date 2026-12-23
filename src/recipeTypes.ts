export type Ingredient = {
  id: string;
  raw: string;
  amount: number | null;
  unit: string;
  name: string;
};

export type Recipe = {
  id: string;
  title: string;
  category: string;
  servings: number;
  ingredientsText: string;
  stepsText: string;
  notes: string;
  photos: string[];
  isPublic: boolean;
  publicId?: string;
  downloadedFromServerId?: string;
  createdAt: string;
  updatedAt: string;
};

export type ShoppingEntry = {
  id: string;
  name: string;
  amount: number | null;
  unit: string;
  recipeTitle: string;
  checked: boolean;
};

export const emptyRecipe = (): Recipe => ({
  id: '', title: '', category: 'Other', servings: 4, ingredientsText: '', stepsText: '',
  notes: '', photos: [], isPublic: false, createdAt: '', updatedAt: ''
});

export function splitLines(value: string): string[] {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

// Understands common forms such as "1 1/2 cups flour", "200 g tomato", and "2 eggs".
// Lines that do not match remain usable as plain ingredient entries.
export function parseIngredientLine(line: string): Ingredient {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const raw = line.trim();
  const match = raw.match(/^([\d.,]+(?:\s+\d+\/\d+|\/\d+)?)\s+(.+)$/u);
  if (!match) return { id, raw, amount: null, unit: '', name: raw };
  const amountText = match[1].replace(',', '.');
  const amount = amountText.includes('/')
    ? (() => { const parts = amountText.split(/\s+/); let total = 0; for (const part of parts) { if (part.includes('/')) { const [a, b] = part.split('/').map(Number); total += b ? a / b : 0; } else total += Number(part) || 0; } return total; })()
    : Number(amountText);
  const parts = match[2].trim().split(/\s+/);
  const possibleUnit = parts.length > 1 ? parts[0] : '';
  const hasUnit = /^(g|kg|mg|ml|l|tsp|tbsp|cup|cups|oz|lb|lbs|pinch|clove|cloves)$/i.test(possibleUnit);
  const unit = hasUnit ? possibleUnit.toLowerCase() : '';
  const normalizedUnit = unit === 'cups' ? 'cup' : unit === 'lbs' ? 'lb' : unit === 'cloves' ? 'clove' : unit;
  return { id, raw, amount: Number.isFinite(amount) ? amount : null, unit: normalizedUnit, name: (hasUnit ? parts.slice(1) : parts).join(' ') };
}

export function scaleAmount(amount: number | null, fromServings: number, toServings: number): number | null {
  if (amount === null || !fromServings || !toServings) return amount;
  return amount * toServings / fromServings;
}

const unitGroups: Record<string, { group: string; factor: number }> = {
  mg: { group: 'mass', factor: 0.001 }, g: { group: 'mass', factor: 1 }, kg: { group: 'mass', factor: 1000 },
  oz: { group: 'mass', factor: 28.3495 }, lb: { group: 'mass', factor: 453.592 }, lbs: { group: 'mass', factor: 453.592 },
  ml: { group: 'volume', factor: 1 }, l: { group: 'volume', factor: 1000 },
  tsp: { group: 'volume', factor: 5 }, tbsp: { group: 'volume', factor: 15 }, cup: { group: 'volume', factor: 240 }, cups: { group: 'volume', factor: 240 }
};

export function convertMeasurement(amount: number, from: string, to: string): number | null {
  const a = unitGroups[from.toLowerCase()]; const b = unitGroups[to.toLowerCase()];
  if (!a || !b || a.group !== b.group) return null;
  return amount * a.factor / b.factor;
}
