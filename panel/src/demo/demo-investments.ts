import { ApiError, type InvestmentPosition } from "@/lib/api";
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

export function createInvestment(positions: InvestmentPosition[], body: Record<string, unknown>) {
  const position: InvestmentPosition = { id: crypto.randomUUID(), space: String(body.space), ...draftOf(body), price_date: isoDate(new Date()), created_at: Date.now() };
  positions.push(position);
  return ok({ position });
}

export function updateInvestment(positions: InvestmentPosition[], body: Record<string, unknown>) {
  const position = find(positions, body.id);
  const draft = draftOf(body);
  const priceDate = draft.price === position.price ? position.price_date : isoDate(new Date());
  Object.assign(position, draft, { price_date: priceDate });
  return ok({ position });
}

export function deleteInvestment(positions: InvestmentPosition[], id: unknown) {
  positions.splice(positions.indexOf(find(positions, id)), 1);
  return ok();
}

/** A small, plausible depot: two ETFs and one share, mostly up. */
export function demoInvestments(space: string, today: Date): InvestmentPosition[] {
  const day = (daysAgo: number) => isoDate(new Date(today.getTime() - 86_400_000 * daysAgo));
  const created = (daysAgo: number) => today.getTime() - 86_400_000 * daysAgo;
  return [
    { id: "position-world", space, name: "iShares Core MSCI World", isin: "IE00B4L5Y983", quantity: 84.316, buy_price: 82.17, price: 104.52, price_date: day(0), created_at: created(400) },
    { id: "position-em", space, name: "Xtrackers MSCI Emerging Markets", isin: "IE00BTJRMP35", quantity: 61.2, buy_price: 49.8, price: 47.35, price_date: day(1), created_at: created(300) },
    { id: "position-sap", space, name: "SAP", isin: "DE0007164600", quantity: 6, buy_price: 171.4, price: 236.9, price_date: day(0), created_at: created(150) },
  ];
}