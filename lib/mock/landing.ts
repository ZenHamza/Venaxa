import type { PublicSettings } from "@/lib/settings";
import { formatAmount } from "@/lib/format";
import { SITE } from "@/lib/site";

const m = SITE.membership;

/*
 * FIX: the payout and withdrawal figures in the copy are read from the same Settings row the
 * admin panel edits. They used to be module-level constants, so the landing page advertised
 * numbers the platform no longer paid.
 */
export function buildFaqs(s: PublicSettings): { q: string; a: string }[] {
  return [
    {
      q: "What do I get with Premium Membership?",
      a: `One payment of PKR ${formatAmount(m.pkr)} (₹${m.inr} in India, US$${m.usd} elsewhere) unlocks the full course library, the task marketplace, your affiliate dashboard and the 5-level network tree.`,
    },
    {
      q: "How do referral earnings work?",
      a: `When someone you invite activates, you earn PKR ${formatAmount(s.l1)}. Your network earns too: PKR ${formatAmount(s.l2)} at level 2, ${formatAmount(s.l3)} at level 3, ${formatAmount(s.l4)} at level 4 and ${formatAmount(s.l5)} at level 5. When both your left and right legs have an active member, you also get a PKR ${formatAmount(s.pairBonus)} pair bonus. Earnings depend on your own activity and aren't guaranteed.`,
    },
    {
      q: "How do I pay for membership?",
      a: "Pay with JazzCash, EasyPaisa, UPI or Binance Pay, then enter the transaction ID and upload your receipt. Our team verifies it and activates your account.",
    },
    {
      q: "How do withdrawals work?",
      a: `Once your wallet reaches PKR ${formatAmount(s.minWithdrawal)}, request a withdrawal to JazzCash, EasyPaisa, NayaPay, SadaPay, UPI, Binance Pay, USDT or Bitcoin. You can follow every request in your wallet until it's paid.`,
    },
    {
      q: "Is my account secure?",
      a: "You can link your phone and turn on two-factor authentication with Google Authenticator, so a password alone can't open your account or move your money.",
    },
  ];
}

/*
 * PLACEHOLDER testimonials for layout only. Replace with real member quotes, used with their
 * permission, before launch. Publishing invented reviews misleads visitors and breaks
 * consumer-protection rules in most markets.
 */
export const TESTIMONIALS: { name: string; city: string; quote: string }[] = [
  { name: "Hira J.", city: "Lahore", quote: "The Excel course alone was worth it. I use it at work every day now." },
  { name: "Arjun M.", city: "Mumbai", quote: "Clear dashboard, and I can see exactly where every referral bonus came from." },
  { name: "Sana M.", city: "Karachi", quote: "I started with the tasks in my free time and moved on to the freelancing course." },
  { name: "Rahim U.", city: "Dhaka", quote: "Withdrawing to my wallet was simple and I could track the status the whole way." },
  { name: "Fatima N.", city: "Islamabad", quote: "The network tree makes it easy to see who in my team still needs to activate." },
  { name: "Daniel B.", city: "Toronto", quote: "Binance Pay worked smoothly from Canada. Setup took a few minutes." },
  { name: "Zara H.", city: "Faisalabad", quote: "Spoken English helped me in interviews. Short lessons fit around my classes." },
  { name: "Priya N.", city: "Kochi", quote: "UPI payment, quick verification, and the courses are genuinely practical." },
];
