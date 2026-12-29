/** Foods that travel in refrigerated containers, with the temperatures published for them. A reference, never a limit: the contract decides. */
import type { Lang } from './text.ts';

export const GROUPS = ['fruit', 'vegetables', 'meat', 'seafood', 'dairy', 'frozen'] as const;
export type Group = (typeof GROUPS)[number];

interface Product {
  group: Group;
  name: Record<Lang, string>;
  /** Published range in °C. Frozen food only has an upper limit. */
  low: number | null;
  high: number;
  /** The range depends on the variety or the growing area. */
  varies?: boolean;
}

const chilled = (group: Group, en: string, es: string, low: number, high = low, varies = false): Product => ({ group, name: { en, es }, low, high, varies });
const frozen = (en: string, es: string): Product => ({ group: 'frozen', name: { en, es }, low: null, high: -18 });

/** Chilled foods: USDA Handbook 669, "Protecting Perishable Foods During Transport by Truck". Frozen foods: Codex Alimentarius, CAC/RCP 8-1976. */
export const PRODUCTS = {
  cherries: chilled('fruit', 'Cherries', 'Cerezas', -1, 0),
  grapes: chilled('fruit', 'Table grapes', 'Uva de mesa', -0.5),
  blueberries: chilled('fruit', 'Blueberries', 'Arándanos', -0.6, 0),
  apples: chilled('fruit', 'Apples', 'Manzanas', -1, 0),
  pears: chilled('fruit', 'Pears', 'Peras', 0),
  kiwifruit: chilled('fruit', 'Kiwifruit', 'Kiwis', 0),
  plums: chilled('fruit', 'Plums', 'Ciruelas', 0),
  peaches: chilled('fruit', 'Peaches and nectarines', 'Duraznos y nectarines', -0.6, 0),
  avocados: chilled('fruit', 'Avocados', 'Paltas', 4, 13, true),
  mandarins: chilled('fruit', 'Mandarins', 'Mandarinas', 4),
  oranges: chilled('fruit', 'Oranges', 'Naranjas', 0, 9, true),
  lemons: chilled('fruit', 'Lemons', 'Limones', 7, 13),
  asparagus: chilled('vegetables', 'Asparagus', 'Espárragos', 0, 2),
  onions: chilled('vegetables', 'Onions', 'Cebollas', 0),
  garlic: chilled('vegetables', 'Garlic', 'Ajos', 0, 1),
  beef: chilled('meat', 'Chilled beef', 'Carne de vacuno refrigerada', 0, 1.1),
  pork: chilled('meat', 'Chilled pork', 'Carne de cerdo refrigerada', 0, 1.1),
  lamb: chilled('meat', 'Chilled lamb', 'Carne de cordero refrigerada', 0, 1.1),
  poultry: chilled('meat', 'Chilled poultry', 'Carne de ave refrigerada', -2.2, 0),
  salmon: chilled('seafood', 'Fresh salmon', 'Salmón fresco', -0.6, 1.1),
  shrimp: chilled('seafood', 'Fresh shrimp', 'Camarones frescos', -0.6, 1.1),
  cheese: chilled('dairy', 'Cheese', 'Quesos', 1, 4, true),
  butter: chilled('dairy', 'Butter', 'Mantequilla', 4),
  frozenFruit: frozen('Frozen fruit', 'Fruta congelada'),
  frozenVegetables: frozen('Frozen vegetables', 'Verduras congeladas'),
  frozenMeat: frozen('Frozen meat', 'Carne congelada'),
  frozenSalmon: frozen('Frozen salmon', 'Salmón congelado'),
  frozenSeafood: frozen('Frozen fish and seafood', 'Pescados y mariscos congelados'),
} satisfies Record<string, Product>;

export type ProductId = keyof typeof PRODUCTS;
export const PRODUCT_IDS = Object.keys(PRODUCTS) as ProductId[];
export const OTHER = 'other';

export const productOf = (id: string): Product | null => (Object.hasOwn(PRODUCTS, id) ? PRODUCTS[id as ProductId] : null);

/** The published range as limits for the engine. */
export function limitsOf(id: ProductId): { setpointC: number; toleranceC: number; frozen?: boolean } {
  const { low, high } = PRODUCTS[id];
  if (low === null) return { setpointC: high, toleranceC: 0, frozen: true };
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return { setpointC: round((low + high) / 2), toleranceC: round((high - low) / 2) };
}

/** Where the plants' and animals' official certificate comes from. */
export type Certificate = 'plant' | 'animal' | 'sea' | 'any';
export function certificateOf(id: string): Certificate {
  if (id === 'frozenMeat') return 'animal';
  if (id === 'frozenSalmon' || id === 'frozenSeafood') return 'sea';
  const group = productOf(id)?.group;
  if (group === 'fruit' || group === 'vegetables') return 'plant';
  if (group === 'meat' || group === 'dairy') return 'animal';
  return group === 'seafood' ? 'sea' : 'any';
}

/** What the shipment carries: one from the list, or the person's own words. */
export interface Cargo {
  product: string;
  productName: string;
}
export const cargoName = ({ product, productName }: Cargo, lang: Lang): string => productOf(product)?.name[lang] ?? productName.trim();

/** At or below this set point the cargo travels frozen, and extra cold does it no harm. */
export const FROZEN_FROM_C = -10;
