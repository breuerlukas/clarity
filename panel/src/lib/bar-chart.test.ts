import { expect, test } from "vitest";
import { barHeight, labelStep } from "@/lib/bar-chart";

test("the largest value fills the chart", () => {
  expect(barHeight(200, 200, 170)).toBe(170);
  expect(barHeight(100, 200, 170)).toBe(85);
});

test("a small value keeps two pixels, nothing draws nothing", () => {
  expect(barHeight(1, 10000, 170)).toBe(2);
  expect(barHeight(0, 10000, 170)).toBe(0);
  expect(barHeight(5, 0, 170)).toBe(0);
});

test("labels thin out once the columns outnumber what fits", () => {
  expect(labelStep(12, 14)).toBe(1);
  expect(labelStep(15, 14)).toBe(2);
  expect(labelStep(40, 14)).toBe(3);
});