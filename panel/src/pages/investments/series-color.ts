const ORDER = [1, 2, 5, 4, 3];

/**
 * The colour of a position by its rank in the depot, so its weighting chip
 * and its part of the allocation bar match; beyond five they share gray.
 * Green comes last, since green next to a position already means profit.
 */
export const seriesColor = (index: number) => (index < ORDER.length ? `var(--series-${ORDER[index]})` : "var(--series-rest)");