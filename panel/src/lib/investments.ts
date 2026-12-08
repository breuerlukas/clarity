import type { InvestmentPosition } from "@/lib/api";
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