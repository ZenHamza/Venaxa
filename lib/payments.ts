import { prisma } from "@/lib/prisma";

/** A deposit option shaped for the forms, so the admin panel and the member pages agree. */
export type DepositMethodView = {
  id: string;
  name: string;
  region: string;
  currency: string;
  membershipPrice: number;
  accountLabel: string;
  accountName: string;
  account: string;
  txIdHint: string | null;
};

export async function getDepositMethods(): Promise<DepositMethodView[]> {
  const methods = await prisma.paymentMethod.findMany({
    where: { isEnabled: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return methods.map((method) => ({
    id: method.id,
    name: method.name,
    region: method.region,
    currency: method.currency,
    membershipPrice: Number(method.price),
    accountLabel: method.accountLabel,
    accountName: method.accountName,
    account: method.accountValue,
    txIdHint: method.txIdHint,
  }));
}

export const CURRENCIES = ["PKR", "INR", "USDT", "USD"] as const;
export const REGIONS = ["Pakistan", "India", "Global"] as const;
