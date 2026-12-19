/**
 * The points of a line chart in a box of the given size: values spread
 * evenly from left to right, the lowest at the bottom and the highest at
 * the top, inset by `pad` so the stroke is not clipped. A flat series runs
 * through the middle.
 */
/**
 * At most `most` of the labels, evenly spread and always with the first
 * and the last, for an axis that names only some of its months.
 */
export function spreadLabels<Label>(labels: Label[], most = 5): Label[] {
  if (labels.length <= most) {
    return labels;
  }
  const step = Math.ceil((labels.length - 1) / (most - 1));
  return [...labels.slice(0, -1).filter((_, index) => index % step === 0), labels.at(-1)!];
}

export function linePoints(values: number[], width: number, height: number, pad = 2): [number, number][] {
  const low = Math.min(...values);
  const span = Math.max(...values) - low;
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values.map((value, index) => [
    Math.round(index * step * 100) / 100,
    Math.round((span === 0 ? height / 2 : pad + (1 - (value - low) / span) * (height - 2 * pad)) * 100) / 100,
  ]);
}

/** The SVG path through the points, as straight segments. */
export function linePath(points: [number, number][]): string {
  return points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x},${y}`).join(" ");
}