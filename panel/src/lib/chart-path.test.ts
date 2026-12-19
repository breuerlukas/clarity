import { expect, test } from "vitest";
import { linePath, linePoints, spreadLabels } from "@/lib/chart-path";

test("spreads values over the box, highest on top", () => {
  expect(linePoints([0, 10, 5], 100, 40, 0)).toEqual([[0, 40], [50, 0], [100, 20]]);
});

test("keeps the stroke inside the box", () => {
  expect(linePoints([1, 2], 10, 20, 2)).toEqual([[0, 18], [10, 2]]);
});

test("draws a flat series through the middle", () => {
  expect(linePoints([3, 3], 10, 20)).toEqual([[0, 10], [10, 10]]);
});

test("joins the points with straight segments", () => {
  expect(linePath([[0, 1], [5, 2]])).toBe("M0,1 L5,2");
});

test("names five of twelve months, first and last included", () => {
  expect(spreadLabels([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])).toEqual([1, 4, 7, 10, 12]);
  expect(spreadLabels([1, 2, 3, 4])).toEqual([1, 2, 3, 4]);
});