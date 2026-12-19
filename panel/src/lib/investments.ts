import type { InvestmentPosition, InvestmentPrice } from "@/lib/api";
import { addDays, addMonths } from "@/lib/dates";
import { total } from "@/lib/overview";

export interface Performance {
  value: number;
  cost: number;
  gain: number;
  /** Gain relative to what was paid, 0 when nothing was paid. */
  share: number;
}

const cents = (amount: number) => Math.round(amount * 100) / 100;

function performanceOf(value: number, cost: number): Performance {
  const gain = cents(value - cost);
  return { value: cents(value), cost: cents(cost), gain, share: cost > 0 ? gain / cost : 0 };
}

/** What one position is worth now against what it cost. */
export function positionPerformance(position: InvestmentPosition): Performance {
  return performanceOf(position.quantity * position.price, position.quantity * position.buy_price);
}

/** The whole depot, summed from the positions. */
export function depotPerformance(positions: InvestmentPosition[]): Performance {
  const each = positions.map(positionPerformance);
  return performanceOf(total(each.map((entry) => entry.value)), total(each.map((entry) => entry.cost)));
}

export interface DepotPoint {
  date: string;
  value: number;
  invested: number;
}

/**
 * The depot's value for every day from its first known price until today:
 * each position at its latest price on or before that day. A position only
 * counts, and its cost only joins the invested line, from its first price on.
 * ponytail: today's units are used for every day, since only prices have a
 * history; add a unit history when buys and sells are tracked.
 */
export function depotHistory(positions: InvestmentPosition[], prices: InvestmentPrice[], today: string): DepotPoint[] {
  const first = prices.reduce<string | null>((earliest, price) => (earliest === null || price.date < earliest ? price.date : earliest), null);
  if (first === null) {
    return [];
  }
  const latest = new Map<string, number>();
  const byDate = new Map<string, InvestmentPrice[]>();
  prices.forEach((price) => byDate.set(price.date, [...(byDate.get(price.date) ?? []), price]));
  const points: DepotPoint[] = [];
  for (let date = first; date <= today; date = addDays(date, 1)) {
    byDate.get(date)?.forEach((price) => latest.set(price.position, price.price));
    const held = positions.filter((position) => latest.has(position.id));
    points.push({
      date,
      value: cents(total(held.map((position) => position.quantity * latest.get(position.id)!))),
      invested: cents(total(held.map((position) => position.quantity * position.buy_price))),
    });
  }
  return points;
}

export interface IntradaySeries {
  position: string;
  points: { time: number; price: number }[];
}

const HOUR = 3_600_000;

/**
 * The depot's value hour by hour over the latest trading day, each hour at
 * the last price it saw. A position whose course starts later counts at its
 * first price before that, one without a course at its saved price; the
 * money put in stays flat. `date` is the hour's start, "2026-12-09T14:00".
 */
export function intradayHistory(positions: InvestmentPosition[], series: IntradaySeries[]): DepotPoint[] {
  const courses = new Map(series.map((entry) => [entry.position, [...entry.points].sort((first, second) => first.time - second.time)]));
  const times = series.flatMap((entry) => entry.points.map((point) => point.time));
  if (times.length === 0) {
    return [];
  }
  const invested = cents(total(positions.map((position) => position.quantity * position.buy_price)));
  const points: DepotPoint[] = [];
  for (let hour = startOfHour(Math.min(...times)); hour <= Math.max(...times); hour += HOUR) {
    const value = total(positions.map((position) => position.quantity * priceBefore(courses.get(position.id), hour + HOUR, position.price)));
    points.push({ date: hourKey(hour), value: cents(value), invested });
  }
  return points;
}

function priceBefore(course: IntradaySeries["points"] | undefined, end: number, saved: number): number {
  if (!course?.length) {
    return saved;
  }
  return course.findLast((point) => point.time < end)?.price ?? course[0].price;
}

function startOfHour(time: number): number {
  const date = new Date(time);
  date.setMinutes(0, 0, 0);
  return date.getTime();
}

function hourKey(time: number): string {
  const date = new Date(time);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:00`;
}

export interface DepotChange {
  amount: number;
  /** Relative to the value at the start, 0 when there was none. */
  share: number;
}

/**
 * What the depot gained or lost between the first and the last point:
 * the change of its value without the money put in meanwhile, so a
 * purchase does not read as a gain.
 */
export function depotChange(points: DepotPoint[]): DepotChange {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) {
    return { amount: 0, share: 0 };
  }
  const amount = cents(last.value - last.invested - (first.value - first.invested));
  return { amount, share: first.value > 0 ? amount / first.value : 0 };
}

export type DepotRange = "1d" | "1w" | "1m" | "3m" | "1y" | "max";

/** The points within the chosen range, counted back from the last one. */
export function inRange<Point extends { date: string }>(points: Point[], range: DepotRange): Point[] {
  const last = points.at(-1);
  if (!last || range === "max") {
    return points;
  }
  return points.filter((point) => point.date >= rangeStart(last.date, range));
}

/** One day back still keeps yesterday, so the curve has two points. */
function rangeStart(last: string, range: Exclude<DepotRange, "max">): string {
  switch (range) {
    case "1d":
      return addDays(last, -1);
    case "1w":
      return addDays(last, -7);
    case "1m":
      return addMonths(last, -1);
    case "3m":
      return addMonths(last, -3);
    case "1y":
      return addMonths(last, -12);
  }
}

export interface Holding {
  position: InvestmentPosition;
  performance: Performance;
  /** Part of the depot's value, 0 to 1. */
  share: number;
}

/** Every position with its share of the depot, largest first. */
export function holdings(positions: InvestmentPosition[]): Holding[] {
  const depot = depotPerformance(positions).value;
  return positions
    .map((position) => {
      const performance = positionPerformance(position);
      return { position, performance, share: depot > 0 ? performance.value / depot : 0 };
    })
    .sort((first, second) => second.performance.value - first.performance.value);
}

/** One position's recorded prices, oldest first, for its sparkline. */
export function priceSeries(position: InvestmentPosition, prices: InvestmentPrice[]): { date: string; price: number }[] {
  return prices.filter((price) => price.position === position.id).map(({ date, price }) => ({ date, price }));
}
