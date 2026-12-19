/**
 * The colours of the spending split, by rank: the largest category is
 * blue, the next orange and so on. Categories beyond the palette share one
 * gray, so the bar and the list stay readable with many of them.
 */
const RANKED = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--category-red)",
  "var(--category-teal)",
  "var(--violet)",
  "var(--series-rest)",
];

export const RANKED_COLORS = RANKED.length;

export const REST_COLOR = "var(--text-label)";

export function rankColor(rank: number): string {
  return RANKED[rank] ?? REST_COLOR;
}