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

export type DepotRange = "3m" | "1y" | "max";

/** The points within the chosen range, counted back from the last one. */
export function inRange(points: DepotPoint[], range: DepotRange): DepotPoint[] {
  const last = points.at(-1);
  if (!last || range === "max") {
    return points;
  }
  const start = addMonths(last.date, range === "3m" ? -3 : -12);
  return points.filter((point) => point.date >= start);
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
