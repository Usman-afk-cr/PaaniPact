import { Bug, Droplets, Package, Sprout, Tractor, Users, WavesHorizontal } from 'lucide-react';

/**
 * Service categories shown on the Nearby Services map.
 * `key` matches the provider's `category`. Labels are translation keys (map.categories.*).
 * Colours are CSS variables (styles/theme.css → --cat-*) so they adapt to dark mode.
 */
export const SERVICE_CATEGORIES = [
  { key: 'tubewell', icon: Droplets },
  { key: 'water', icon: WavesHorizontal },
  { key: 'fertilizer', icon: Package },
  { key: 'equipment', icon: Tractor },
  { key: 'pesticide', icon: Bug },
  { key: 'seed', icon: Sprout },
  { key: 'farmer', icon: Users },
];

export const CATEGORY_BY_KEY = Object.fromEntries(SERVICE_CATEGORIES.map((c) => [c.key, c]));

export const categoryColor = (key) => `var(--cat-${key})`;

/** Translation keys: map.categories.<key> (full label) and map.categoriesShort.<key>. */
export const categoryLabelKey = (key) => `map.categories.${key}`;
export const categoryShortKey = (key) => `map.categoriesShort.${key}`;
