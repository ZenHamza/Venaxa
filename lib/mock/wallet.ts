/* UI only — mock wallet data until the API exists. */

export type TxCategory = "deposit" | "withdrawal" | "bonus" | "membership";
export type TxStatus = "completed" | "pending" | "rejected";

export type Transaction = {
  id: string;
  date: string; // ISO date
  category: TxCategory;
  label: string;
  amount: number; // PKR, signed
  status: TxStatus;
  reference: string;
};

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: "t01", date: "2026-11-19", category: "bonus", label: "Pair match bonus", amount: 300, status: "completed", reference: "PMB-77120" },
  { id: "t02", date: "2026-11-18", category: "withdrawal", label: "Withdrawal · JazzCash", amount: -1000, status: "pending", reference: "WD-310944" },
  { id: "t03", date: "2026-11-17", category: "bonus", label: "L1 referral bonus", amount: 200, status: "completed", reference: "REF-55821" },
  { id: "t04", date: "2026-11-16", category: "bonus", label: "Task reward", amount: 50, status: "rejected", reference: "TSK-19044" },
  { id: "t05", date: "2026-11-15", category: "bonus", label: "L2 referral bonus", amount: 100, status: "completed", reference: "REF-55790" },
  { id: "t06", date: "2026-11-13", category: "bonus", label: "Task reward", amount: 50, status: "completed", reference: "TSK-18977" },
  { id: "t07", date: "2026-11-11", category: "withdrawal", label: "Withdrawal · EasyPaisa", amount: -1500, status: "completed", reference: "WD-309812" },
  { id: "t08", date: "2026-11-09", category: "bonus", label: "Pair match bonus", amount: 300, status: "completed", reference: "PMB-76988" },
  { id: "t09", date: "2026-11-07", category: "bonus", label: "L3 referral bonus", amount: 100, status: "completed", reference: "REF-55402" },
  { id: "t10", date: "2026-11-04", category: "bonus", label: "L1 referral bonus", amount: 200, status: "completed", reference: "REF-55211" },
  { id: "t11", date: "2026-11-02", category: "withdrawal", label: "Withdrawal · Binance Pay", amount: -800, status: "rejected", reference: "WD-308471" },
  { id: "t12", date: "2026-10-29", category: "bonus", label: "L5 referral bonus", amount: 50, status: "completed", reference: "REF-54930" },
  { id: "t13", date: "2026-10-24", category: "bonus", label: "Task reward", amount: 75, status: "completed", reference: "TSK-18350" },
  { id: "t14", date: "2026-10-18", category: "bonus", label: "L1 referral bonus", amount: 200, status: "completed", reference: "REF-54511" },
  { id: "t15", date: "2026-10-09", category: "withdrawal", label: "Withdrawal · JazzCash", amount: -600, status: "completed", reference: "WD-306120" },
  { id: "t16", date: "2026-09-21", category: "bonus", label: "L1 referral bonus", amount: 200, status: "completed", reference: "REF-53880" },
  { id: "t17", date: "2026-08-15", category: "deposit", label: "Membership deposit · JazzCash", amount: 1000, status: "completed", reference: "JC-48211903" },
  { id: "t18", date: "2026-08-14", category: "deposit", label: "Membership deposit · JazzCash", amount: 1000, status: "rejected", reference: "JC-48199127" },
];

/* ------------------------------- Withdrawals ------------------------------ */

export type WithdrawMethodId =
  | "jazzcash"
  | "easypaisa"
  | "nayapay"
  | "sadapay"
  | "upi"
  | "gpay"
  | "binance"
  | "usdt"
  | "btc";

export type WithdrawMethod = {
  id: WithdrawMethodId;
  name: string;
  region: "Pakistan" | "India" | "Global";
  accountLabel: string;
  accountPlaceholder: string;
  /** Loose format check for the account field. */
  pattern: RegExp;
};

export const WITHDRAW_METHODS: WithdrawMethod[] = [
  { id: "jazzcash", name: "JazzCash", region: "Pakistan", accountLabel: "Mobile wallet number", accountPlaceholder: "03XXXXXXXXX", pattern: /^03\d{9}$/ },
  { id: "easypaisa", name: "EasyPaisa", region: "Pakistan", accountLabel: "Mobile wallet number", accountPlaceholder: "03XXXXXXXXX", pattern: /^03\d{9}$/ },
  { id: "nayapay", name: "NayaPay", region: "Pakistan", accountLabel: "NayaPay number or ID", accountPlaceholder: "03XXXXXXXXX", pattern: /^.{5,}$/ },
  { id: "sadapay", name: "SadaPay", region: "Pakistan", accountLabel: "SadaPay number", accountPlaceholder: "03XXXXXXXXX", pattern: /^03\d{9}$/ },
  { id: "upi", name: "UPI", region: "India", accountLabel: "UPI ID", accountPlaceholder: "name@bank", pattern: /^[\w.-]{2,}@[\w]{2,}$/ },
  { id: "gpay", name: "Google Pay", region: "India", accountLabel: "GPay UPI ID", accountPlaceholder: "name@okaxis", pattern: /^[\w.-]{2,}@[\w]{2,}$/ },
  { id: "binance", name: "Binance Pay", region: "Global", accountLabel: "Binance Pay ID", accountPlaceholder: "9-digit Pay ID", pattern: /^\d{6,12}$/ },
  { id: "usdt", name: "USDT (TRC20)", region: "Global", accountLabel: "TRC20 wallet address", accountPlaceholder: "T…", pattern: /^T[1-9A-HJ-NP-Za-km-z]{33}$/ },
  { id: "btc", name: "Bitcoin", region: "Global", accountLabel: "BTC wallet address", accountPlaceholder: "bc1…", pattern: /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/ },
];

