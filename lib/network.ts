/* Client-safe types and helpers for the binary network tree. The DB loader lives in lib/network-server.ts. */

export type NetworkNode = {
  id: string;
  name: string;
  referralCode: string;
  active: boolean;
  isYou: boolean;
  /** 0 = you, 1..n = depth below you. */
  level: number;
  leg: "root" | "left" | "right";
  earnings: number;
  joined: string; // ISO date
  sponsor: string | null;
  left: NetworkNode | null;
  right: NetworkNode | null;
};

/** Levels shown in the tree, including you. */
export const NETWORK_DEPTH = 12;

export function countDescendants(node: NetworkNode | null): number {
  if (!node) return 0;
  return (node.left ? 1 + countDescendants(node.left) : 0) + (node.right ? 1 + countDescendants(node.right) : 0);
}

export function countActive(node: NetworkNode | null): number {
  if (!node) return 0;
  return (node.active ? 1 : 0) + countActive(node.left) + countActive(node.right);
}

/* ------------------------------ Referral tree ----------------------------- */

/**
 * The referral (sponsor) tree: who brought whom. Unlike the binary placement
 * tree a member can have any number of direct referrals, which is the structure
 * commissions actually follow.
 */
export type ReferralNode = {
  id: string;
  name: string;
  referralCode: string;
  active: boolean;
  isYou: boolean;
  /** 0 = you, 1 = direct referral, 2 = their referral, ... */
  level: number;
  earnings: number;
  joined: string; // ISO date
  sponsor: string | null;
  /** Direct referrals in the database — can exceed `children` when the view is capped. */
  directs: number;
  children: ReferralNode[];
};

/** Levels loaded for the referral tree, including you. */
export const REFERRAL_DEPTH = 8;

/** Hard cap so a very large organisation still renders quickly. */
export const REFERRAL_MAX_NODES = 800;

export function countReferralNodes(node: ReferralNode | null): number {
  if (!node) return 0;
  return 1 + node.children.reduce((sum, child) => sum + countReferralNodes(child), 0);
}

export function countReferralActive(node: ReferralNode | null): number {
  if (!node) return 0;
  return (node.active ? 1 : 0) + node.children.reduce((sum, child) => sum + countReferralActive(child), 0);
}
