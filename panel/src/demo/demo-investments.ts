import { ApiError, type InvestmentPosition, type InvestmentPrice } from "@/lib/api";
import { isoDate } from "@/lib/dates";

const ok = (data: object = {}) => ({ success: true, ...data });
const ISIN = /^[A-Z]{2}[A-Z0-9]{10}$/;
const decimal = (places: number) => new RegExp(`^\\d{1,9}(\\.\\d{1,${places}})?$`);

/** Checked like the api does, so the demo answers with the same codes. */
function draftOf(body: Record<string, unknown>) {
  const name = String(body.name ?? "").trim().slice(0, 80);
  const isin = String(body.isin ?? "").trim().toUpperCase();
  const [quantity, buyPrice, price] = [body.quantity, body.buy_price, body.price].map((value) => String(value ?? ""));
  if (!name || (isin && !ISIN.test(isin)) || !decimal(6).test(quantity) || Number(quantity) <= 0 || !decimal(4).test(buyPrice) || !decimal(4).test(price)) {
    throw new ApiError(400, 8301);
  }
  return { name, isin: isin || null, quantity: Number(quantity), buy_price: Number(buyPrice), price: Number(price) };
}

function find(positions: InvestmentPosition[], id: unknown) {
  const position = positions.find((entry) => entry.id === id);
  if (!position) {
    throw new ApiError(400, 8300);
  }
  return position;
}

/** Like the api: today's price of the position, replacing one set earlier today. */
function record(prices: InvestmentPrice[], position: InvestmentPosition) {
  const existing = prices.find((price) => price.position === position.id && price.date === position.price_date);
  if (existing) {
    existing.price = position.price;
  } else {
    prices.push({ position: position.id, date: position.price_date, price: position.price });
  }
}

export function createInvestment(positions: InvestmentPosition[], prices: InvestmentPrice[], body: Record<string, unknown>) {
  const position: InvestmentPosition = { id: crypto.randomUUID(), space: String(body.space), ...draftOf(body), price_date: isoDate(new Date()), created_at: Date.now() };
  positions.push(position);
  record(prices, position);
  return ok({ position });
}

export function updateInvestment(positions: InvestmentPosition[], prices: InvestmentPrice[], body: Record<string, unknown>) {
  const position = find(positions, body.id);
  const draft = draftOf(body);
  const priceDate = draft.price === position.price ? position.price_date : isoDate(new Date());
  Object.assign(position, draft, { price_date: priceDate });
  record(prices, position);
  return ok({ position });
}

export function deleteInvestment(positions: InvestmentPosition[], prices: InvestmentPrice[], id: unknown) {
  const position = find(positions, id);
  positions.splice(positions.indexOf(position), 1);
  prices.splice(0, prices.length, ...prices.filter((price) => price.position !== position.id));
  return ok();
}

/**
 * Daily prices from each position's first day until today: a seeded random
 * walk with a slight drift, scaled so it starts at the buy price and ends at
 * today's price exactly.
 */
export function demoPrices(positions: InvestmentPosition[], today: Date): InvestmentPrice[] {
  return positions.flatMap((position, index) => {
    const days = Math.round((today.getTime() - position.created_at) / 86_400_000);
    let seed = 7919 * (index + 1);
    const next = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
    const walk = [0];
    for (let day = 1; day <= days; day++) {
      walk.push(walk[day - 1] + next() * 0.03);
    }
    const end = walk[days];
    const start = Math.log(position.buy_price);
    const target = Math.log(position.price);
    return walk.map((step, day) => ({
      position: position.id,
      date: isoDate(new Date(today.getTime() - 86_400_000 * (days - day))),
      price: Math.round(Math.exp(start + step - (end * day) / days + ((target - start) * day) / days) * 100) / 100,
    }));
  });
}

/** A small, plausible depot: two ETFs and one share, mostly up. */
export function demoInvestments(space: string, today: Date): InvestmentPosition[] {
  const day = (daysAgo: number) => isoDate(new Date(today.getTime() - 86_400_000 * daysAgo));
  const created = (daysAgo: number) => today.getTime() - 86_400_000 * daysAgo;
  return [
    { id: "position-world", space, name: "iShares Core MSCI World", isin: "IE00B4L5Y983", quantity: 84.316, buy_price: 82.17, price: 104.52, price_date: day(0), created_at: created(540) },
    { id: "position-em", space, name: "Xtrackers MSCI Emerging Markets", isin: "IE00BTJRMP35", quantity: 61.2, buy_price: 49.8, price: 47.35, price_date: day(0), created_at: created(300) },
    { id: "position-sap", space, name: "SAP", isin: "DE0007164600", quantity: 6, buy_price: 171.4, price: 236.9, price_date: day(0), created_at: created(150) },
  ];
}

/**
 * A made-up trading day from 08:00 until now in steps of five minutes, each
 * position drifting gently around its price and ending on it.
 */
export function demoIntraday(positions: InvestmentPosition[]) {
  const start = new Date();
  start.setHours(8, 0, 0, 0);
  const steps = Math.max(2, Math.floor((Date.now() - start.getTime()) / 300_000));
  return positions.map((position, index) => ({
    position: position.id,
    points: Array.from({ length: steps }, (_, step) => ({
      time: start.getTime() + step * 300_000,
      price: Math.round(position.price * (1 + (0.006 * Math.sin(step / 9 + index) - 0.004) * (1 - step / (steps - 1))) * 100) / 100,
    })),
  }));
}