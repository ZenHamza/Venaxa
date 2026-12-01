import type { Transaction as WalletTransaction, TxCategory, TxStatus } from "@/lib/mock/wallet";
import type { Customer, CustomerRole, CustomerStatus } from "@/lib/mock/admin";
import type { Activity, ActivityStatus } from "@/lib/mock/overview";

export type DbTransaction = {
  id: string;
  type: string;
  amount: unknown;
  status: string;
  reference: string | null;
  createdAt: Date;
};

const TX_LABEL: Record<string, string> = {
  DEPOSIT: "Membership deposit",
  AFFILIATE_L1: "L1 referral bonus",
  AFFILIATE_L2: "L2 referral bonus",
  AFFILIATE_L3: "L3 referral bonus",
  AFFILIATE_L4: "L4 referral bonus",
  AFFILIATE_L5: "L5 referral bonus",
  PAIR_BONUS: "Pair match bonus",
  TASK_EARNING: "Task reward",
  WITHDRAWAL: "Withdrawal",
  ADJUSTMENT: "Admin adjustment",
  MEMBERSHIP: "Membership purchase",
};

function txCategory(type: string): TxCategory {
  if (type === "DEPOSIT") return "deposit";
  if (type === "WITHDRAWAL") return "withdrawal";
  if (type === "MEMBERSHIP") return "membership";
  return "bonus";
}

function txStatus(status: string): TxStatus {
  if (status === "COMPLETED") return "completed";
  if (status === "PENDING") return "pending";
  return "rejected";
}

export function toWalletTransaction(tx: DbTransaction): WalletTransaction {
  const category = txCategory(tx.type);
  const magnitude = Number(tx.amount);
  return {
    id: tx.id,
    date: tx.createdAt.toISOString().slice(0, 10),
    category,
    label: TX_LABEL[tx.type] ?? tx.type,
    amount: category === "withdrawal" ? -Math.abs(magnitude) : magnitude,
    status: txStatus(tx.status),
    reference: tx.reference ?? tx.id.slice(-8).toUpperCase(),
  };
}

export function toActivity(tx: DbTransaction, detail = ""): Activity {
  const status = txStatus(tx.status) as ActivityStatus;
  const magnitude = Number(tx.amount);
  return {
    id: tx.id,
    date: tx.createdAt.toISOString().slice(0, 10),
    type: TX_LABEL[tx.type] ?? tx.type,
    detail: detail || (tx.reference ?? tx.id.slice(-8).toUpperCase()),
    amount: tx.type === "WITHDRAWAL" ? -Math.abs(magnitude) : magnitude,
    status,
  };
}

export type DbCustomer = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  walletBalance: unknown;
  isActive: boolean;
  isAdmin: boolean;
  isAgent: boolean;
  isSuspended: boolean;
  createdAt: Date;
  _count?: { sponsored: number };
  deposits?: { amount: unknown }[];
};

export function toCustomer(user: DbCustomer): Customer {
  const status: CustomerStatus = user.isSuspended ? "suspended" : user.isActive ? "active" : "inactive";
  const role: CustomerRole = user.isAdmin ? "admin" : user.isAgent ? "agent" : "user";
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    phone: user.phoneNumber ?? "—",
    referrals: user._count?.sponsored ?? 0,
    deposit: Number(user.deposits?.[0]?.amount ?? 0),
    balance: Number(user.walletBalance),
    status,
    role,
    joined: user.createdAt.toISOString().slice(0, 10),
  };
}

export function daysAgo(date: Date): number {
  return Math.max(0, Math.round((Date.now() - date.getTime()) / 60_000));
}
