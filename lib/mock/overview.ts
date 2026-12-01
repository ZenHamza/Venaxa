/* UI only — mock data until the API exists. */

export const MOCK_USER = {
  id: "VX-10241",
  name: "Ayesha Khan",
  email: "ayesha@venaxa.example",
  image: "",
  referralCode: "AYK2041",
  status: "active" as const,
  memberSince: "2026-08-14",
};

export const MOCK_STATS = {
  totalTeam: 247,
  totalTeamDelta: 18,
  directReferrals: 12,
  directReferralsDelta: 2,
  walletBalance: 1500,
  currency: "PKR",
  pendingWithdrawal: 1000,
};

export type EarningsPoint = { date: string; amount: number };

/** 30 days of deterministic earnings ending on 2026-11-19. */
export const MOCK_EARNINGS: EarningsPoint[] = (() => {
  const end = Date.UTC(2026, 10, 19);
  const day = 86_400_000;
  // Repeatable pseudo-random walk so server and client render the same numbers.
  let seed = 48271;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 30 }, (_, i) => {
    const trend = 120 + i * 9;
    const spike = rand() > 0.88 ? 300 : 0; // occasional pair-match bonus day
    const amount = Math.round((trend + rand() * 90 + spike) / 10) * 10;
    return { date: new Date(end - (29 - i) * day).toISOString().slice(0, 10), amount };
  });
})();

export type ActivityStatus = "completed" | "pending" | "rejected";

export type Activity = {
  id: string;
  date: string;
  type: string;
  detail: string;
  amount: number;
  status: ActivityStatus;
};

export const MOCK_ACTIVITY: Activity[] = [
  { id: "a1", date: "2026-11-19", type: "Pair match bonus", detail: "Hamza ↔ Sana", amount: 300, status: "completed" },
  { id: "a2", date: "2026-11-18", type: "Withdrawal", detail: "JazzCash ••• 4821", amount: -1000, status: "pending" },
  { id: "a3", date: "2026-11-17", type: "L1 referral bonus", detail: "Bilal Ahmed joined", amount: 200, status: "completed" },
  { id: "a4", date: "2026-11-16", type: "Task reward", detail: "Course review · Excel Basics", amount: 50, status: "rejected" },
  { id: "a5", date: "2026-11-15", type: "L2 referral bonus", detail: "Via Usman Tariq", amount: 100, status: "completed" },
];
