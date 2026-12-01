/* UI only — shared types and static gateway metadata. Live data comes from the database. */

import type { GatewayId } from "@/components/payments/GatewayMark";

/* ------------------------------ Revenue chart ----------------------------- */

export type RevenuePoint = { week: string; revenue: number; payouts: number };

/** 12 weeks ending the week of 2026-11-16 (week start dates). */
export const REVENUE_SERIES: RevenuePoint[] = [
  { week: "2026-08-31", revenue: 62_000, payouts: 41_500 },
  { week: "2026-09-07", revenue: 71_000, payouts: 46_200 },
  { week: "2026-09-14", revenue: 68_000, payouts: 49_800 },
  { week: "2026-09-21", revenue: 84_000, payouts: 52_100 },
  { week: "2026-09-28", revenue: 92_000, payouts: 61_300 },
  { week: "2026-10-05", revenue: 88_000, payouts: 64_900 },
  { week: "2026-10-12", revenue: 104_000, payouts: 70_200 },
  { week: "2026-10-19", revenue: 118_000, payouts: 79_600 },
  { week: "2026-10-26", revenue: 112_000, payouts: 83_400 },
  { week: "2026-11-02", revenue: 131_000, payouts: 88_700 },
  { week: "2026-11-09", revenue: 146_000, payouts: 97_300 },
  { week: "2026-11-16", revenue: 171_000, payouts: 107_500 },
];

/* ------------------------------- Admin stats ------------------------------ */

/** Base user counts (the only hand-entered inputs on the admin Overview besides REVENUE_SERIES). */
export const ADMIN_USER_COUNTS = {
  total: 2847,
  active: 1203,
  newThisWeek: 132,
};

const sum = (key: "revenue" | "payouts") => REVENUE_SERIES.reduce((total, point) => total + point[key], 0);

/**
 * Everything on the admin Overview is derived from REVENUE_SERIES and ADMIN_USER_COUNTS,
 * so the stat cards, the chart and its header totals can never disagree.
 */
export const ADMIN_STATS = (() => {
  const totalDeposits = sum("revenue");
  const totalWithdrawals = sum("payouts");
  return {
    totalUsers: ADMIN_USER_COUNTS.total,
    totalUsersDelta: ADMIN_USER_COUNTS.newThisWeek,
    activeUsers: ADMIN_USER_COUNTS.active,
    activeShare: Math.round((ADMIN_USER_COUNTS.active / ADMIN_USER_COUNTS.total) * 100),
    totalDeposits,
    totalWithdrawals,
    netMargin: totalDeposits - totalWithdrawals,
    weeks: REVENUE_SERIES.length,
  };
})();

/* ------------------------------ Activity feed ----------------------------- */

export type AdminActivityKind = "deposit" | "withdrawal" | "signup" | "approval" | "rejection" | "task" | "suspension" | "settings";

export type AdminActivity = {
  id: string;
  kind: AdminActivityKind;
  title: string;
  detail: string;
  amount?: number; // PKR, signed
  minutesAgo: number;
};

export const ADMIN_ACTIVITY: AdminActivity[] = [
  { id: "aa1", kind: "deposit", title: "Hamza Iqbal submitted a deposit", detail: "JazzCash · TID 48311207", amount: 1000, minutesAgo: 2 },
  { id: "aa2", kind: "approval", title: "Deposit approved for Sana Malik", detail: "Account activated · 5 payouts queued", amount: 1000, minutesAgo: 9 },
  { id: "aa3", kind: "withdrawal", title: "Bilal Ahmed requested a withdrawal", detail: "EasyPaisa · 0300-555-0142", amount: -2500, minutesAgo: 14 },
  { id: "aa4", kind: "signup", title: "New signup: Kiran Rao", detail: "Referred by Arjun Mehta · India", minutesAgo: 22 },
  { id: "aa5", kind: "task", title: "38 task proofs waiting for review", detail: "Oldest submitted 6 hours ago", minutesAgo: 35 },
  { id: "aa6", kind: "rejection", title: "Deposit rejected for Omar Farooq", detail: "Receipt amount didn't match", amount: 1000, minutesAgo: 48 },
  { id: "aa7", kind: "withdrawal", title: "Payout sent to Fatima Noor", detail: "Binance Pay · 25 USDT", amount: -2500, minutesAgo: 63 },
  { id: "aa8", kind: "suspension", title: "Account suspended: Imran Butt", detail: "Duplicate accounts on one device", minutesAgo: 96 },
  { id: "aa9", kind: "settings", title: "Pair bonus changed to PKR 300", detail: "By Sara Ahmed", minutesAgo: 180 },
  { id: "aa10", kind: "signup", title: "New signup: Tanvir Hasan", detail: "Referred by Rahim Uddin · Bangladesh", minutesAgo: 240 },
];

/* -------------------------------- Customers ------------------------------- */

export type CustomerStatus = "active" | "inactive" | "suspended";
export type CustomerRole = "user" | "agent" | "admin";

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  referrals: number;
  deposit: number;
  balance: number;
  status: CustomerStatus;
  role: CustomerRole;
  joined: string;
};

// Phone numbers use the reserved-looking 555 block; they are not real.
export const MOCK_CUSTOMERS: Customer[] = [
  { id: "VX-10241", name: "Ayesha Khan", email: "ayesha@venaxa.example", phone: "0300-555-0101", referrals: 12, deposit: 1000, balance: 1500, status: "active", role: "agent", joined: "2026-08-14" },
  { id: "VX-10278", name: "Bilal Ahmed", email: "bilal.ahmed@mail.example", phone: "0300-555-0142", referrals: 7, deposit: 1000, balance: 4200, status: "active", role: "user", joined: "2026-09-01" },
  { id: "VX-10315", name: "Sana Malik", email: "sana.malik@mail.example", phone: "0321-555-0177", referrals: 9, deposit: 1000, balance: 2640, status: "active", role: "user", joined: "2026-09-08" },
  { id: "VX-10352", name: "Hamza Iqbal", email: "hamza.i@mail.example", phone: "0333-555-0119", referrals: 3, deposit: 0, balance: 0, status: "inactive", role: "user", joined: "2026-11-18" },
  { id: "VX-10389", name: "Fatima Noor", email: "fatima.noor@mail.example", phone: "0345-555-0163", referrals: 21, deposit: 1000, balance: 9850, status: "active", role: "agent", joined: "2026-08-20" },
  { id: "VX-10426", name: "Usman Tariq", email: "usman.t@mail.example", phone: "0300-555-0188", referrals: 5, deposit: 1000, balance: 1120, status: "active", role: "user", joined: "2026-09-22" },
  { id: "VX-10463", name: "Imran Butt", email: "imran.butt@mail.example", phone: "0312-555-0135", referrals: 0, deposit: 1000, balance: 300, status: "suspended", role: "user", joined: "2026-10-03" },
  { id: "VX-10500", name: "Arjun Mehta", email: "arjun.m@mail.example", phone: "+91 98555 01204", referrals: 14, deposit: 1250, balance: 5310, status: "active", role: "agent", joined: "2026-08-29" },
  { id: "VX-10537", name: "Priya Nair", email: "priya.nair@mail.example", phone: "+91 98555 01277", referrals: 2, deposit: 1250, balance: 640, status: "active", role: "user", joined: "2026-10-11" },
  { id: "VX-10574", name: "Rahim Uddin", email: "rahim.u@mail.example", phone: "+880 1555 010433", referrals: 6, deposit: 1000, balance: 1980, status: "active", role: "user", joined: "2026-09-30" },
  { id: "VX-10611", name: "Omar Farooq", email: "omar.f@mail.example", phone: "0301-555-0150", referrals: 0, deposit: 0, balance: 0, status: "inactive", role: "user", joined: "2026-11-15" },
  { id: "VX-10648", name: "Zara Hussain", email: "zara.h@mail.example", phone: "0322-555-0124", referrals: 4, deposit: 1000, balance: 870, status: "active", role: "user", joined: "2026-10-19" },
  { id: "VX-10685", name: "Daniel Brooks", email: "dan.brooks@mail.example", phone: "+1 415 555 0136", referrals: 1, deposit: 2800, balance: 450, status: "active", role: "user", joined: "2026-10-25" },
  { id: "VX-10722", name: "Mehak Shah", email: "mehak.shah@mail.example", phone: "0334-555-0191", referrals: 0, deposit: 0, balance: 0, status: "inactive", role: "user", joined: "2026-11-17" },
  { id: "VX-10759", name: "Sara Ahmed", email: "sara@venaxa.example", phone: "0300-555-0100", referrals: 0, deposit: 0, balance: 0, status: "active", role: "admin", joined: "2026-08-01" },
];

/* --------------------------------- Payments -------------------------------- */

export type GatewayKind = "wallet" | "bank" | "upi" | "crypto";

export type AdminGateway = {
  id: GatewayId;
  name: string;
  region: "Pakistan" | "India" | "Global";
  kind: GatewayKind;
  enabled: boolean;
  /** Transactions through this gateway in the last 30 days. */
  volume30d: number;
};

export const ADMIN_GATEWAYS: AdminGateway[] = [
  { id: "jazzcash", name: "JazzCash", region: "Pakistan", kind: "wallet", enabled: true, volume30d: 612 },
  { id: "easypaisa", name: "EasyPaisa", region: "Pakistan", kind: "wallet", enabled: true, volume30d: 488 },
  { id: "nayapay", name: "NayaPay", region: "Pakistan", kind: "wallet", enabled: true, volume30d: 97 },
  { id: "sadapay", name: "SadaPay", region: "Pakistan", kind: "wallet", enabled: false, volume30d: 0 },
  { id: "bank", name: "Bank Transfer", region: "Pakistan", kind: "bank", enabled: true, volume30d: 54 },
  { id: "upi", name: "UPI", region: "India", kind: "upi", enabled: true, volume30d: 231 },
  { id: "gpay", name: "Google Pay", region: "India", kind: "upi", enabled: false, volume30d: 0 },
  { id: "binance", name: "Binance Pay", region: "Global", kind: "crypto", enabled: true, volume30d: 143 },
  { id: "usdt", name: "USDT (TRC20)", region: "Global", kind: "crypto", enabled: true, volume30d: 76 },
  { id: "btc", name: "Bitcoin", region: "Global", kind: "crypto", enabled: false, volume30d: 0 },
];

export type PendingDeposit = {
  id: string;
  userId: string;
  name: string;
  gateway: string;
  amount: number;
  currency: "PKR" | "INR" | "USDT";
  txId: string;
  minutesAgo: number;
};

export const PENDING_DEPOSITS: PendingDeposit[] = [
  { id: "pd1", userId: "VX-10352", name: "Hamza Iqbal", gateway: "JazzCash", amount: 1000, currency: "PKR", txId: "48311207", minutesAgo: 2 },
  { id: "pd2", userId: "VX-10722", name: "Mehak Shah", gateway: "EasyPaisa", amount: 1000, currency: "PKR", txId: "EP-2291044", minutesAgo: 41 },
  { id: "pd3", userId: "VX-10611", name: "Omar Farooq", gateway: "JazzCash", amount: 1000, currency: "PKR", txId: "48309955", minutesAgo: 75 },
  { id: "pd4", userId: "VX-10796", name: "Kiran Rao", gateway: "UPI", amount: 800, currency: "INR", txId: "431208876512", minutesAgo: 118 },
  { id: "pd5", userId: "VX-10833", name: "Tanvir Hasan", gateway: "Binance Pay", amount: 10, currency: "USDT", txId: "BP-77812033", minutesAgo: 240 },
  { id: "pd6", userId: "VX-10870", name: "Noor Fatima", gateway: "NayaPay", amount: 1000, currency: "PKR", txId: "NP-0098812", minutesAgo: 395 },
];

/* --------------------------------- Settings -------------------------------- */

// Single source of truth for the membership price. Payout amounts and withdrawal
// limits live in the Settings table — read them with getPublicSettings().
export const MEMBERSHIP_PRICE_PKR = 1000;

/* ------------------------------ Admins & agents ----------------------------- */

export type AdminUser = { id: string; name: string; email: string; role: "Owner" | "Admin"; addedOn: string };

export const MOCK_ADMINS: AdminUser[] = [
  { id: "ad1", name: "Sara Ahmed", email: "sara@venaxa.example", role: "Owner", addedOn: "2026-08-01" },
  { id: "ad2", name: "Faisal Khan", email: "faisal@venaxa.example", role: "Admin", addedOn: "2026-08-03" },
  { id: "ad3", name: "Maryam Zafar", email: "maryam@venaxa.example", role: "Admin", addedOn: "2026-09-12" },
  { id: "ad4", name: "Rohan Das", email: "rohan@venaxa.example", role: "Admin", addedOn: "2026-10-27" },
];

export type Agent = { id: string; name: string; region: string; referrals: number; teamSize: number; commission: number };

export const MOCK_AGENTS: Agent[] = [
  { id: "ag1", name: "Fatima Noor", region: "Lahore", referrals: 21, teamSize: 186, commission: 48_600 },
  { id: "ag2", name: "Arjun Mehta", region: "Mumbai", referrals: 14, teamSize: 121, commission: 33_250 },
  { id: "ag3", name: "Ayesha Khan", region: "Karachi", referrals: 12, teamSize: 247, commission: 29_900 },
  { id: "ag4", name: "Ali Raza", region: "Islamabad", referrals: 11, teamSize: 94, commission: 21_400 },
  { id: "ag5", name: "Nusrat Jahan", region: "Dhaka", referrals: 9, teamSize: 77, commission: 17_150 },
  { id: "ag6", name: "Daniyal Qureshi", region: "Faisalabad", referrals: 8, teamSize: 63, commission: 14_800 },
  { id: "ag7", name: "Esha Kapoor", region: "Delhi", referrals: 6, teamSize: 41, commission: 9_350 },
  { id: "ag8", name: "Saad Anwar", region: "Toronto", referrals: 4, teamSize: 18, commission: 4_900 },
];

export const minutesAgoLabel = (m: number) =>
  m < 1 ? "just now" : m < 60 ? `${m}m ago` : m < 60 * 24 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
