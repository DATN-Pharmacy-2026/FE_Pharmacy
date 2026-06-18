import { ROUTE_PATHS } from '@routes/route-paths';
import type { Category } from '@services/catalog/catalog.types';

export type PublicCategory = Category & {
  linkTo?: string;
};

const CATEGORY_NAME_TRANSLATIONS: Record<string, string> = {
  cosmetics: 'Duoc my pham',
  'medical equipment': 'Thiet bi y te',
  'functional foods': 'Thuc pham chuc nang',
  'personal care': 'Cham soc ca nhan',
};

const FALLBACK_CATEGORY_NAMES = [
  'Thuoc',
  'Cham soc ca nhan',
  'Duoc my pham',
  'Thiet bi y te',
  'Thuc pham chuc nang',
] as const;

const normalizeKey = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const toTitleCase = (value: string) =>
  value
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const localizeCategoryName = (name: string) => {
  const normalized = normalizeKey(name);
  return toTitleCase(CATEGORY_NAME_TRANSLATIONS[normalized] ?? normalized);
};

export const normalizePublicCategories = (categories: Category[]): PublicCategory[] => {
  const deduped = new Map<string, PublicCategory>();

  for (const category of categories) {
    if (!category.isActive) continue;

    const localizedName = localizeCategoryName(category.name);
    const dedupeKey = normalizeKey(localizedName);
    const nextCategory: PublicCategory = {
      ...category,
      name: localizedName,
    };
    const previous = deduped.get(dedupeKey);

    if (!previous || (nextCategory.productCount ?? -1) > (previous.productCount ?? -1)) {
      deduped.set(dedupeKey, nextCategory);
    }
  }

  return Array.from(deduped.values()).sort((a, b) => {
    const aCount = typeof a.productCount === 'number' ? a.productCount : -1;
    const bCount = typeof b.productCount === 'number' ? b.productCount : -1;
    const countDiff = bCount - aCount;
    if (countDiff !== 0) return countDiff;
    return a.name.localeCompare(b.name);
  });
};

export const buildFallbackPublicCategories = (): PublicCategory[] =>
  FALLBACK_CATEGORY_NAMES.map((name, index) => ({
    id: `fallback-${index}`,
    name: toTitleCase(name),
    slug: normalizeKey(name).replace(/\s+/g, '-'),
    isActive: true,
    createdAt: '',
    updatedAt: '',
    linkTo: `${ROUTE_PATHS.PRODUCTS}?q=${encodeURIComponent(toTitleCase(name))}`,
  }));
