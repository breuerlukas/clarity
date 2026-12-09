import { describe, expect, it } from "vitest";
import type { InvestmentPosition, InvestmentPrice } from "@/lib/api";
import { depotHistory, depotPerformance, holdings, inRange, positionPerformance } from "@/lib/investments";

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

describe("depotHistory", () => {
  const world = { id: "world", quantity: 10, buy_price: 100, price: 120 } as InvestmentPosition;
  const sap = { id: "sap", quantity: 2, buy_price: 150, price: 200 } as InvestmentPosition;
  const price = (position: string, date: string, value: number) => ({ position, date, price: value }) as InvestmentPrice;
  const prices = [price("world", "2026-10-01", 100), price("world", "2026-10-03", 110), price("sap", "2026-10-03", 180), price("world", "2026-10-05", 120)];

  it("carries each price forward and adds positions from their first price", () => {
    const points = depotHistory([world, sap], prices, "2026-10-05");
    expect(points.map((point) => point.value)).toEqual([1000, 1000, 1460, 1460, 1560]);
    expect(points.map((point) => point.invested)).toEqual([1000, 1000, 1300, 1300, 1300]);
  });

  it("is empty without prices and cuts to the range", () => {
    expect(depotHistory([world], [], "2026-10-05")).toEqual([]);
    const points = depotHistory([world], [price("world", "2025-01-01", 90)], "2026-10-05");
    expect(inRange(points, "3m")[0].date).toBe("2026-07-05");
    expect(inRange(points, "max")).toHaveLength(points.length);
  });
});

describe("holdings", () => {
  it("orders by value and gives each its share", () => {
    const result = holdings([position(1, 10, 100), position(3, 10, 100)]);
    expect(result.map((holding) => holding.share)).toEqual([0.75, 0.25]);
  });
});