import i18n from "@/locales/i18n";
import { amountsHidden, maskAmount } from "@/lib/privacy";

const locale = () => i18n.resolvedLanguage ?? "de";

/** Every amount goes through here, so hiding them needs no other place. */
/** A real minus sign instead of the hyphen Intl writes, as figures need. */
const withMinus = (text: string) => text.replace("-", "\u2212");

export function formatMoney(
  amount: number,
  currency = "EUR",
  options: { signed?: boolean; compact?: boolean; whole?: boolean } = {},
): string {
  const format = new Intl.NumberFormat(locale(), {
    style: "currency",
    currency,
    signDisplay: options.signed ? "exceptZero" : "auto",
    // German doesn't shorten thousands, so a decimal there reads "31.064,6 €".
    ...(options.compact
      ? { notation: "compact", maximumFractionDigits: Math.abs(amount) < 1000 ? 1 : 0 }
      : {}),
    ...(options.whole ? { maximumFractionDigits: 0 } : {}),
  });
  return withMinus(amountsHidden() ? maskAmount(format.formatToParts(amount)) : format.format(amount));
}

export function formatPercent(share: number): string {
  return withMinus(
    new Intl.NumberFormat(locale(), {
      style: "percent",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(share),
  );
}

/** "Okt." for chart axes. */
export function formatMonthShort(month: string): string {
  const [year, index] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(locale(), { month: "short" }).format(
    new Date(year, index - 1, 1),
  );
}

export function formatMonth(month: string): string {
  const [year, index] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(locale(), {
    month: "long",
    year: "numeric",
  }).format(new Date(year, index - 1, 1));
}

/** "Dezember" for a month, without its year. */
export function formatMonthName(month: string): string {
  const [year, index] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(locale(), { month: "long" }).format(new Date(year, index - 1, 1));
}

/** "19. November" for a day of a month; a day the month lacks is its last. */
export function formatDayOfMonth(month: string, day: number): string {
  const [year, index] = month.split("-").map(Number);
  const last = new Date(year, index, 0).getDate();
  return new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long" }).format(new Date(year, index - 1, Math.min(day, last)));
}

export function formatDay(date: string): string {
  return new Intl.DateTimeFormat(locale(), {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(`${date}T12:00:00`));
}

/** "heute", "gestern" or "7. Dez." for the latest bookings. */
export function formatRecentDay(date: string): string {
  const day = new Date(`${date}T12:00:00`);
  const age = Math.round((new Date().setHours(12, 0, 0, 0) - day.getTime()) / 86_400_000);
  return age === 0 || age === 1
    ? new Intl.RelativeTimeFormat(locale(), { numeric: "auto" }).format(-age, "day")
    : new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short" }).format(day);
}

/** "10.12." for a date column in a list. */
export function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat(locale(), { day: "2-digit", month: "2-digit" }).format(new Date(`${date}T12:00:00`));
}

/** "Mittwoch, 9. Dezember" above a page title. */
export function formatLongDay(date: string): string {
  return new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${date}T12:00:00`));
}

export function formatWeekday(date: string): string {
  return new Intl.DateTimeFormat(locale(), { weekday: "short" }).format(new Date(`${date}T12:00:00`));
}

export function formatDate(value: string | number): string {
  const date =
    typeof value === "number" ? new Date(value) : new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat(locale(), { dateStyle: "medium" }).format(date);
}

export function formatRelative(timestamp: number): string {
  const minutes = Math.round((timestamp - Date.now()) / 60000);
  const format = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  if (Math.abs(minutes) < 60) {
    return format.format(minutes, "minute");
  }
  if (Math.abs(minutes) < 60 * 48) {
    return format.format(Math.round(minutes / 60), "hour");
  }
  return format.format(Math.round(minutes / 1440), "day");
}

/** "DE89 3704 0044 0532 0130 00" becomes "DE89 •••• 3000". */
export function maskIban(iban: string | null): string {
  if (!iban) {
    return "";
  }
  const compact = iban.replace(/\s/g, "");
  return `${compact.slice(0, 4)} •••• ${compact.slice(-4)}`;
}

/**
 * Names an account together with its bank, so two "Girokonto" at different
 * banks can be told apart; without a name the masked IBAN stands in.
 */
export function accountLabel(bank: string, account: { name: string; iban: string | null }): string {
  return `${bank}, ${account.name || maskIban(account.iban)}`;
}