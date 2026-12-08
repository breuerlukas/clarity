import { describe, expect, it } from "vitest";
import type { InvestmentPosition } from "@/lib/api";
import { depotPerformance, positionPerformance } from "@/lib/investments";

const position = (quantity: number, buy_price: number, price: number) =>
  ({ quantity, buy_price, price }) as InvestmentPosition;

describe("investments", () => {
  it("values a position and its gain against the buy price", () => {
    const result = positionPerformance(position(12.5, 80, 96.4));
    expect(result).toEqual({ value: 1205, cost: 1000, gain: 205, share: 0.205 });
  });

  it("sums the depot and relates the gain to what was paid in total", () => {
    const result = depotPerformance([position(10, 100, 90), position(2, 50, 100)]);
    expect(result.value).toBe(1100);
    expect(result.gain).toBe(0);
    expect(result.share).toBe(0);
  });

  it("has no share without cost", () => {
    expect(positionPerformance(position(3, 0, 10)).share).toBe(0);
    expect(depotPerformance([]).value).toBe(0);
  });
});