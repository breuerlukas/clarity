import type { NewPasskey, PasskeySignature } from "@/lib/passkey";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: number;

  constructor(status: number, code?: number) {
    super(`Request failed with status ${status}${code ? ` (${code})` : ""}`);
    this.status = status;
    this.code = code;
  }
}

type Payload = Record<string, unknown>;

/**
 * The session lives in an HttpOnly cookie the browser sends on its own; this
 * code never sees it. The custom header is what the api checks to tell
 * requests from this panel apart from forged cross-site ones.
 */
async function request<T>(
  method: "GET" | "POST",
  path: string,
  body?: Payload,
): Promise<T> {
  if (import.meta.env.VITE_DEMO === "true") {
    const { handleDemoRequest } = await import("@/demo/demo-server");
    return (await handleDemoRequest(method, path, body)) as T;
  }
  const response = await fetch(`/v1${path}`, {
    method,
    credentials: "same-origin",
    headers: {
      "X-Clarity-Request": "1",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new ApiError(response.status, data?.error?.code);
  }
  return data as T;
}

const get = <T>(path: string) => request<T>("GET", path);
const post = <T>(path: string, body: Payload = {}) =>
  request<T>("POST", path, body);

/**
 * A category's key: the name of a built-in one ("GROCERIES") or the id of
 * one the owner created.
 */
export type Category = string;

export type CategoryKind = "SPENDING" | "INCOME";

export interface CategoryDetails {
  key: Category;
  /** Null while a built-in category keeps its translated label. */
  name: string | null;
  icon: string;
  color: string;
  kind: CategoryKind;
  keywords: string[];
  hidden: boolean;
  built_in: boolean;
  /** Payday, transfers and fixed costs depend on it: never hidden or deleted. */
  system: boolean;
}

/** The most the owner wants to spend on a category per pay cycle in a space. */
export interface CategoryBudget {
  category: Category;
  limit: number;
}

export type CategoryDraft = Pick<CategoryDetails, "name" | "icon" | "color" | "kind" | "keywords">;

export interface Transaction {
  id: string;
  account: string;
  date: string;
  amount: number;
  currency: string;
  counterparty: string;
  description: string;
  category: Category;
  counterparty_iban?: string | null;
  /** The categories it is split into, with its sign; empty when not split. */
  splits?: SplitPart[];
  /** The receipt that belongs to it. */
  receipt?: string | null;
}

export interface SplitPart {
  category: Category;
  amount: number;
}

/**
 * The cash of a space. Its entries are transactions on `id`; ATM
 * withdrawals (category CASH) since `started_on` fill it.
 */
export interface CashWallet {
  id: string;
  space: string;
  balance: number;
  currency: string;
  started_on: string;
}

/** Something saved up for; `account` set means its balance is what is saved. */
/** An ETF or share held in a space; prices are per unit. */
export interface InvestmentPosition {
  id: string;
  space: string;
  name: string;
  isin: string | null;
  quantity: number;
  buy_price: number;
  price: number;
  /** When the price was last changed. */
  price_date: string;
  created_at: number;
}

/** The price of one position on one day. */
export interface InvestmentPrice {
  position: string;
  date: string;
  price: number;
}

export interface TradeRepublicLink {
  status: "PENDING" | "CONNECTED" | "EXPIRED";
  synced_at: number | null;
  last_error: string | null;
  required_action?: string;
  qr_payload?: string;
}

export interface InvestmentDraft {
  name: string;
  isin: string;
  quantity: number;
  buy_price: number;
  price: number;
}

export interface SavingsGoal {
  id: string;
  space: string;
  name: string;
  icon: string;
  target: number;
  target_date: string | null;
  account: string | null;
  /** Set aside by hand; ignored while an account is linked. */
  saved: number;
  created_at: number;
}

export type SavingsGoalDraft = Pick<SavingsGoal, "name" | "icon" | "target" | "target_date" | "account">;

export interface CashEntryDraft {
  date: string;
  /** Negative for money spent. */
  amount: number;
  counterparty: string;
  category: Category;
  note: string;
}

export interface ReceiptItem {
  name: string;
  amount: number;
}

/** A photographed or uploaded receipt with what was read from it. */
export interface Receipt {
  id: string;
  space: string;
  /** The card payment or cash entry it belongs to; null until assigned. */
  transaction: string | null;
  merchant: string;
  date: string | null;
  total: number | null;
  items: ReceiptItem[];
  file: { name: string; content_type: string; size: number };
  created_at: number;
}

/** The fields the owner corrects, the date and total empty while unknown. */
export interface ReceiptDraft {
  merchant: string;
  date: string;
  total: string;
  items: ReceiptItem[];
}

export interface ReceiptUpload {
  name: string;
  content_type: string;
  /** Base64. */
  content: string;
}

export interface Account {
  id: string;
  /** The space it shows in: where it was moved to, else its connection's. */
  space: string;
  /** Left out of every view but the accounts page for now. */
  hidden: boolean;
  name: string;
  iban: string | null;
  currency: string;
  balance: number | null;
  last_synced_at: number;
  sync_failure: string | null;
  /** Counts towards the room left until payday. */
  spending: boolean;
}

export interface Connection {
  id: string;
  /** The space its accounts belong to. */
  space: string;
  bank_name: string;
  bank_country: string;
  valid_until: number;
  /** Kept by hand: no bank feeds it, so it has no consent and no sync. */
  manual?: boolean;
  accounts: Account[];
}

/** Missing: the booking is overdue; ended: a cycle later, or cancelled. */
export type RecurringStatus = "ACTIVE" | "MISSING" | "ENDED";

export interface RecurringPayment {
  /** What its bookings are grouped by; its settings are stored under it. */
  key: string;
  counterparty: string;
  category: Category;
  amount: number;
  previous_amount: number;
  currency: string;
  cycle: "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY";
  last_date: string;
  next_date: string;
  monthly_amount: number;
  status: RecurringStatus;
  /** The day a cancelled one ends. */
  cancelled_on: string | null;
  /** Set while the owner keeps a missing one running. */
  dismissed_last_date: string | null;
  /** The owner said it is no fixed cost; left out everywhere but its list. */
  ignored: boolean;
  /** What the owner calls it; null shows the counterparty. */
  name: string | null;
  notice_days: number | null;
  /** The last day to cancel before the next renewal, with a notice period. */
  cancel_by: string | null;
}

export interface RecurringSettingDraft {
  cancelled_on: string;
  /** The last booking the owner said "not ended" for; empty for none. */
  dismissed_last_date: string;
  notice_days: string;
  ignored: boolean;
  /** Empty shows the counterparty again. */
  name: string;
}

export type BillingInterval = "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "YEARLY";

/**
 * A customer contract. It renews by another term after each term unless it
 * was cancelled `notice_months` before; `end_date` is its last day.
 */
export interface Contract {
  id: string;
  space: string;
  customer: string;
  /** Per invoice, net. */
  amount: number;
  interval: BillingInterval;
  start_date: string;
  term_months: number;
  notice_months: number;
  end_date: string | null;
  created_at: number;
}

export type ContractDraft = Omit<Contract, "id" | "space" | "end_date" | "created_at">;

export type SpaceKind = "PERSONAL" | "BUSINESS";

/**
 * A separate set of banks (and, for a business, contracts). The first space
 * has no name until the owner gives it one.
 */
export interface Space {
  id: string;
  slug: string;
  name: string;
  icon: string;
  kind: SpaceKind;
  /** What to spend per pay cycle beyond fixed costs; null for the suggestion. */
  monthly_budget: number | null;
}

/**
 * What a business booking is: a contract payment, a private withdrawal
 * (Privatentnahme), a private deposit (Einlage) or none of these.
 */
export type PaymentKind = "CONTRACT" | "WITHDRAWAL" | "DEPOSIT" | "NONE";

export interface BusinessTransaction extends Transaction {
  /** What the owner assigned by hand; null leaves it to the automatic match. */
  assignment: { kind: PaymentKind; contract: string | null } | null;
  /** The invoices this booking pays, with the part that goes to each. */
  invoices: { id: string; number: string; amount: number }[];
}

export type MailSecurity = "SSL" | "STARTTLS";

/** An IMAP mailbox of a business space; its password never comes back. */
export interface Mailbox {
  id: string;
  space: string;
  host: string;
  port: number;
  security: MailSecurity;
  username: string;
  /** Mails here are invoices to the business, and payment advices. */
  incoming_folder: string;
  /** Mails here are invoices the business sent; null watches none. */
  outgoing_folder: string | null;
  last_checked_at: number | null;
  /** Why the last check failed; null when it worked. */
  last_error: string | null;
  created_at: number;
}

export interface MailboxDraft {
  host: string;
  port: number;
  security: MailSecurity;
  username: string;
  /** Empty keeps the stored one of an existing mailbox. */
  password: string;
  incoming_folder: string;
  /** Empty watches no sent folder. */
  outgoing_folder: string;
}

/** INCOMING: the business pays it. OUTGOING: it sent it, a customer pays. */
export type InvoiceDirection = "INCOMING" | "OUTGOING";
export type InvoiceFormat = "XRECHNUNG" | "ZUGFERD" | "PDF" | "OCR";
export type InvoiceStatus = "OPEN" | "ANNOUNCED" | "PARTIAL" | "PAID" | "OVERDUE";

export interface InvoicePayment {
  id: string;
  transaction: string;
  /** The part of the transaction applied to this invoice, positive. */
  amount: number;
  /** Booking date of the transaction. */
  date: string;
  /** Linked by the automatic match rather than by hand. */
  automatic: boolean;
}

export interface Invoice {
  id: string;
  space: string;
  direction: InvoiceDirection;
  number: string;
  issuer: string;
  recipient: string;
  /** The account the money goes to (the issuer's), if the invoice names one. */
  iban: string | null;
  currency: string;
  net_amount: number | null;
  tax_amount: number | null;
  gross_amount: number;
  invoice_date: string;
  due_date: string | null;
  format: InvoiceFormat;
  /** Read from a plain PDF or a scan: fields may be wrong until confirmed. */
  needs_review: boolean;
  /** Marked as fully paid by hand or by an early-payment discount. */
  settled: boolean;
  /** The day a payment advice announced it. */
  announced_at: string | null;
  announced_amount: number | null;
  mail: { subject: string; sender: string; received_at: number } | null;
  document: { name: string; content_type: string; size: number } | null;
  payments: InvoicePayment[];
  paid_amount: number;
  /** Zero once settled. */
  open_amount: number;
  /** First that applies: PAID, OVERDUE, PARTIAL, ANNOUNCED, OPEN. */
  status: InvoiceStatus;
  created_at: number;
}

/** The fields the owner corrects, amounts and optional fields as text. */
export interface InvoiceDraft {
  direction: InvoiceDirection;
  number: string;
  issuer: string;
  recipient: string;
  /** Empty for none. */
  iban: string;
  currency: string;
  /** Empty when unknown. */
  net_amount: string;
  /** Empty when unknown. */
  tax_amount: string;
  gross_amount: string;
  invoice_date: string;
  /** Empty for none. */
  due_date: string;
}

export type MatchReason = "NUMBER" | "AMOUNT" | "IBAN" | "NAME";

export interface PaymentSuggestion {
  transaction: Transaction;
  reasons: MatchReason[];
}

/** Where notifications are mailed and which ones; the password stays on the server. */
export interface NotificationSettings {
  enabled: boolean;
  host: string;
  port: number;
  security: MailSecurity;
  username: string;
  has_password: boolean;
  sender: string;
  recipient: string;
  /** The language of the mails. */
  language: string;
  consent_events: boolean;
  sync_events: boolean;
  price_events: boolean;
}

export type NotificationDraft = Omit<NotificationSettings, "has_password"> & {
  /** Empty keeps the stored one. */
  password: string;
};

export interface Bank {
  name: string;
  country: string;
  maximum_consent_validity: number;
}

export interface Passkey {
  id: string;
  platform: string;
  browser: string;
  mobile: boolean;
  created_at: number;
}

export interface OwnerSession {
  id: string;
  ip_address: string;
  platform: string;
  browser: string;
  mobile: boolean;
  opened_at: number;
  last_seen_at: number;
  current: boolean;
}

export interface SetupAnswer {
  totp_uri: string;
  totp_secret: string;
  qr_code: string;
}

/** Amounts as strings and empty strings for none, as the api parses them. */
const investmentPayload = (draft: InvestmentDraft) => ({
  ...draft,
  quantity: String(draft.quantity),
  buy_price: String(draft.buy_price),
  price: String(draft.price),
});

const goalPayload = (draft: SavingsGoalDraft) => ({
  ...draft,
  target: String(draft.target),
  target_date: draft.target_date ?? "",
  account: draft.account ?? "",
});

export const api = {
  setupStatus: () => get<{ setup_required: boolean }>("/setup/status/"),
  checkSetupCode: (setupCode: string) =>
    post("/setup/check/", { setup_code: setupCode }),
  setup: (setupCode: string, name: string, password: string) =>
    post<SetupAnswer>("/setup/", { setup_code: setupCode, name, password }),
  confirmSetup: (setupCode: string, code: string) =>
    post("/setup/confirm/", { setup_code: setupCode, code }),
  login: (name: string, password: string, code: string) =>
    post("/login/", { name, password, code }),
  passkeyChallenge: () => post<{ challenge: string }>("/login/passkey/challenge/"),
  loginWithPasskey: (signature: PasskeySignature) => post("/login/passkey/", { ...signature }),
  passkeys: () => get<{ passkeys: Passkey[] }>("/passkeys/"),
  createPasskey: (passkey: NewPasskey, password: string) =>
    post("/passkeys/create/", { ...passkey, password }),
  deletePasskey: (id: string) => post("/passkeys/delete/", { id }),
  logout: () => post("/logout/"),
  session: () => get<{ name: string }>("/session/"),
  rename: (name: string) => post("/account/name/", { name }),
  changePassword: (currentPassword: string, newPassword: string) =>
    post("/account/password/", {
      current_password: currentPassword,
      new_password: newPassword,
    }),
  notifications: () =>
    get<{ settings: NotificationSettings | Record<string, never> }>("/notifications/"),
  updateNotifications: (draft: NotificationDraft) =>
    post<{ settings: NotificationSettings }>("/notifications/update/", { ...draft }),
  testNotification: () => post("/notifications/test/"),
  sessions: () => get<{ sessions: OwnerSession[] }>("/sessions/"),
  closeSession: (id: string) => post("/sessions/close/", { id }),
  closeOtherSessions: () => post<{ closed: number }>("/sessions/close-others/"),
  spaces: () => get<{ spaces: Space[] }>("/spaces/"),
  createSpace: (name: string, icon: string, kind: SpaceKind) =>
    post<{ space: Space }>("/spaces/create/", { name, icon, kind }),
  updateSpace: (id: string, name: string, icon: string) =>
    post<{ space: Space }>("/spaces/update/", { id, name, icon }),
  /** Without an amount the panel suggests one again. */
  changeMonthlyBudget: (id: string, amount: number | null) =>
    post<{ space: Space }>("/spaces/budget/", { id, amount: amount === null ? "" : String(amount) }),
  deleteSpace: (id: string) => post("/spaces/delete/", { id }),
  transactions: (space: string, from: string, to: string) =>
    get<{ transactions: Transaction[] }>(
      `/transactions/?space=${space}&from=${from}&to=${to}`,
    ),
  categorize: (id: string, category: Category, remember: boolean) =>
    post<{ updated: number }>("/transactions/category/", {
      id,
      category,
      remember,
    }),
  splitTransaction: (id: string, splits: SplitPart[]) =>
    post<{ splits: SplitPart[] }>("/transactions/split/", {
      id,
      splits: splits.map((part) => ({ ...part, amount: String(part.amount) })),
    }),
  cashWallet: (space: string) => get<{ wallet: CashWallet }>(`/cash/?space=${space}`),
  countCash: (space: string, balance: number) =>
    post<{ wallet: CashWallet }>("/cash/count/", { space, balance: String(balance) }),
  createCashEntry: (space: string, draft: CashEntryDraft) =>
    post<{ transaction: Transaction }>("/cash/entries/create/", { space, ...draft, amount: String(draft.amount) }),
  updateCashEntry: (id: string, draft: CashEntryDraft) =>
    post<{ transaction: Transaction }>("/cash/entries/update/", { id, ...draft, amount: String(draft.amount) }),
  deleteCashEntry: (id: string) => post("/cash/entries/delete/", { id }),
  receipts: (space: string) => get<{ receipts: Receipt[] }>(`/receipts/?space=${space}`),
  scanReceipt: (space: string, upload: ReceiptUpload) =>
    post<{ receipt: Receipt }>("/receipts/scan/", { space, ...upload }),
  updateReceipt: (id: string, draft: ReceiptDraft) =>
    post<{ receipt: Receipt }>("/receipts/update/", {
      id,
      ...draft,
      items: draft.items.map((item) => ({ ...item, amount: String(item.amount) })),
    }),
  deleteReceipt: (id: string) => post("/receipts/delete/", { id }),
  receiptSuggestions: (id: string) =>
    get<{ suggestions: Transaction[] }>(`/receipts/suggestions/?id=${id}`),
  attachReceipt: (id: string, transaction: string) =>
    post<{ receipt: Receipt; transaction: Transaction }>("/receipts/attach/", { id, transaction }),
  bookReceiptAsCash: (id: string, category: Category) =>
    post<{ receipt: Receipt; transaction: Transaction }>("/receipts/cash/", { id, category }),
  goals: (space: string) => get<{ goals: SavingsGoal[] }>(`/goals/?space=${space}`),
  createGoal: (space: string, draft: SavingsGoalDraft) =>
    post<{ goal: SavingsGoal }>("/goals/create/", { space, ...goalPayload(draft) }),
  updateGoal: (id: string, draft: SavingsGoalDraft) =>
    post<{ goal: SavingsGoal }>("/goals/update/", { id, ...goalPayload(draft) }),
  depositToGoal: (id: string, amount: number) =>
    post<{ goal: SavingsGoal }>("/goals/deposit/", { id, amount: String(amount) }),
  deleteGoal: (id: string) => post("/goals/delete/", { id }),
  investments: (space: string) =>
    get<{ positions: InvestmentPosition[]; prices: InvestmentPrice[] }>(`/investments/?space=${space}`),
  createInvestment: (space: string, draft: InvestmentDraft) =>
    post<{ position: InvestmentPosition }>("/investments/create/", { space, ...investmentPayload(draft) }),
  updateInvestment: (id: string, draft: InvestmentDraft) =>
    post<{ position: InvestmentPosition }>("/investments/update/", { id, ...investmentPayload(draft) }),
  deleteInvestment: (id: string) => post("/investments/delete/", { id }),
  intraday: (space: string) =>
    get<{ series: { position: string; points: { time: number; price: number }[] }[] }>(`/investments/intraday/?space=${space}`),
  tradeRepublic: (space: string) =>
    get<{ link: TradeRepublicLink | null }>(`/investments/trade-republic/?space=${space}`),
  startTradeRepublicLogin: (space: string, phone: string, pin: string) =>
    post<{ link: TradeRepublicLink }>("/investments/trade-republic/login/", { space, phone, pin }),
  startTradeRepublicQr: (space: string) =>
    post<{ qr_payload: string }>("/investments/trade-republic/qr/", { space }),
  confirmTradeRepublic: (space: string, code: string) =>
    post<{ link: TradeRepublicLink }>("/investments/trade-republic/confirm/", { space, code }),
  syncTradeRepublic: (space: string) =>
    post<{ link: TradeRepublicLink | null }>("/investments/trade-republic/sync/", { space }),
  unlinkTradeRepublic: (space: string) => post("/investments/trade-republic/unlink/", { space }),
  categories: () => get<{ categories: CategoryDetails[] }>("/categories/"),
  createCategory: (draft: CategoryDraft) =>
    post<{ category: CategoryDetails }>("/categories/create/", { ...draft, name: draft.name ?? "" }),
  updateCategory: (key: Category, draft: CategoryDraft, hidden: boolean) =>
    post<{ category: CategoryDetails }>("/categories/update/", { key, ...draft, name: draft.name ?? "", hidden }),
  resetCategory: (key: Category) =>
    post<{ category: CategoryDetails }>("/categories/reset/", { key }),
  deleteCategory: (key: Category, target: Category) =>
    post<{ moved: number }>("/categories/delete/", { key, target }),
  budgets: (space: string) => get<{ budgets: CategoryBudget[] }>(`/budgets/?space=${space}`),
  /** Without a limit the category's budget is removed. */
  updateBudget: (space: string, category: Category, limit: number | null) =>
    post("/budgets/update/", { space, category, limit: limit === null ? "" : String(limit) }),
  recurring: (space: string) =>
    get<{ payments: RecurringPayment[] }>(`/recurring/?space=${space}`),
  updateRecurringSetting: (space: string, key: string, draft: RecurringSettingDraft) =>
    post("/recurring/settings/", { space, key, ...draft }),
  connections: () => get<{ connections: Connection[] }>("/connections/"),
  moveAccount: (id: string, space: string) => post("/accounts/space/", { id, space }),
  hideAccount: (id: string, hidden: boolean) => post("/accounts/hidden/", { id, hidden }),
  markSpending: (id: string, spending: boolean) =>
    post("/accounts/spending/", { id, spending }),
  createManualAccount: (space: string, draft: { bank: string; name: string; balance: number; spending: boolean }) =>
    post("/accounts/manual/create/", { space, ...draft, balance: String(draft.balance) }),
  changeManualBalance: (id: string, balance: number) =>
    post("/accounts/manual/balance/", { id, balance: String(balance) }),
  synchronize: () => post<{ started: boolean }>("/connections/sync/"),
  removeConnection: (id: string) => post("/connections/delete/", { id }),
  banks: (country: string) =>
    get<{ banks: Bank[] }>(`/banks/?country=${encodeURIComponent(country)}`),
  startConnection: (bank: Bank, space: string) =>
    post<{ url: string }>("/connections/start/", {
      bank: bank.name,
      country: bank.country,
      maximum_consent_validity: bank.maximum_consent_validity,
      space,
    }),
  completeConnection: (code: string, state: string) =>
    post<{ space: string }>("/connections/complete/", { code, state }),
  businessTransactions: (space: string, from: string, to: string) =>
    get<{ transactions: BusinessTransaction[] }>(
      `/business/transactions/?space=${space}&from=${from}&to=${to}`,
    ),
  assignPayment: (id: string, kind: PaymentKind | "AUTO", contract?: string) =>
    post("/business/transactions/assign/", { id, kind, contract: contract ?? "" }),
  contracts: (space: string) =>
    get<{ contracts: Contract[] }>(`/business/contracts/?space=${space}`),
  createContract: (space: string, draft: ContractDraft) =>
    post<{ contract: Contract }>("/business/contracts/create/", { space, ...draft }),
  updateContract: (id: string, draft: ContractDraft) =>
    post<{ contract: Contract }>("/business/contracts/update/", { id, ...draft }),
  endContract: (id: string, endDate: string) =>
    post<{ contract: Contract }>("/business/contracts/end/", { id, end_date: endDate }),
  resumeContract: (id: string) =>
    post<{ contract: Contract }>("/business/contracts/resume/", { id }),
  deleteContract: (id: string) => post("/business/contracts/delete/", { id }),
  mailboxes: (space: string) =>
    get<{ mailboxes: Mailbox[] }>(`/business/mailboxes/?space=${space}`),
  mailFolders: (id: string | null, draft: MailboxDraft) =>
    post<{ folders: string[] }>("/business/mailboxes/folders/", { id: id ?? "", ...draft }),
  createMailbox: (space: string, draft: MailboxDraft) =>
    post<{ mailbox: Mailbox }>("/business/mailboxes/create/", { space, ...draft }),
  updateMailbox: (id: string, draft: MailboxDraft) =>
    post<{ mailbox: Mailbox }>("/business/mailboxes/update/", { id, ...draft }),
  deleteMailbox: (id: string) => post("/business/mailboxes/delete/", { id }),
  checkMailboxes: (space: string) =>
    post<{ started: boolean }>("/business/mailboxes/check/", { space }),
  invoices: (space: string) =>
    get<{ invoices: Invoice[] }>(`/business/invoices/?space=${space}`),
  updateInvoice: (id: string, draft: InvoiceDraft) =>
    post<{ invoice: Invoice }>("/business/invoices/update/", { id, ...draft }),
  settleInvoice: (id: string, settled: boolean) =>
    post<{ invoice: Invoice }>("/business/invoices/settle/", { id, settled }),
  deleteInvoice: (id: string) => post("/business/invoices/delete/", { id }),
  paymentSuggestions: (id: string) =>
    get<{ suggestions: PaymentSuggestion[] }>(`/business/invoices/suggestions/?id=${id}`),
  linkPayment: (invoice: string, transaction: string) =>
    post<{ invoice: Invoice }>("/business/invoices/payments/link/", { invoice, transaction }),
  unlinkPayment: (id: string) =>
    post<{ invoice: Invoice }>("/business/invoices/payments/unlink/", { id }),
};

/** Where the browser loads a receipt's photo or PDF. */
export const receiptFileUrl = (id: string) =>
  `/v1/receipts/file/?id=${encodeURIComponent(id)}`;

/** Where the browser downloads an invoice's original file. */
export const invoiceDocumentUrl = (id: string) =>
  `/v1/business/invoices/document/?id=${encodeURIComponent(id)}`;