# Venaxa — EdTech & Affiliate Network SaaS

## 🎯 Overview
Venaxa is a premium EdTech platform combining digital course delivery, micro-task earning, and a 5-level affiliate network visualization. Users purchase a Premium Membership to unlock course access, then earn commissions by referring others and completing tasks. The platform features a binary network tree (Left/Right legs), multi-level affiliate payouts, and a full admin control panel.

**Target Markets:** Pakistan, India, Bangladesh, USA, Canada.
**Primary Domain:** venaxa.xyz

## 🎨 Design System (Strict)
| Token | Hex | Usage |
|---|---|---|
| Midnight Black | `#0B0B0C` | Primary background |
| Pure White | `#FFFFFF` | Text, panels |
| Lime Green | `#C6F432` | CTAs, active states, highlights |
| Muted Surface | `#1A1A1C` | Cards, secondary panels |
| Border | `#2A2A2E` | Dividers, outlines |

Dark-mode native. Dense SaaS aesthetic. Mobile-first.

## 🧱 Stack (Locked)
- **Frontend:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS + shadcn/ui + Radix UI
- **Icons:** Lucide React
- **Animations:** Framer Motion + Magic UI + Aceternity UI
- **Charts:** Recharts
- **Tree Viz:** react-d3-tree + React Bits
- **Auth:** NextAuth v5 (Credentials + Google OAuth)
- **ORM:** Prisma
- **Database:** PostgreSQL 16
- **Queue:** Redis + BullMQ
- **Email:** Resend (OTP delivery)
- **Uploads:** UploadThing
- **Blog:** MDX + SSG

## 🛠️ Skill Mapping (Which Tool for Which Task)
The AI Agent **MUST** use the specific repositories/skills listed below for their respective tasks. Do not use generic solutions where a skill is specified.

| Task | Skill / Repo to Use | Why |
|---|---|---|
| **Overall Dashboard Layout** | `UI UX Pro Max` (https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Provides enterprise-grade dashboard structures. |
| **Design Polish & Typography** | `Taste Skill` + `Impeccable` (https://github.com/Leonxlnx/taste-skill) | Prevents generic AI UI. Ensures premium spacing and contrast. |
| **Landing Page Hero** | `Aceternity UI` + `Magic UI` | Spotlight effects, animated text, and glowing buttons. |
| **Interactive Network Tree** | `React Bits` (https://github.com/DavidHDev/react-bits) | Provides advanced React canvas/SVG components. |
| **Base Components** | `shadcn/ui` + `Radix UI` + `Lucide` | Accessible, headless, themeable UI primitives. |
| **SEO & Blog** | `Open SEO` (https://github.com/every-app/open-seo) | OpenGraph generation, JSON-LD, sitemap architecture. |
| **Images (Blog/Courses)** | `Perchance` (https://perchance.org/) | AI image generation for banners and thumbnails. |
| **Auth** | `NextAuth v5` | Google OAuth + Credentials. |
| **File Uploads** | `UploadThing` | Receipts, task proofs, course thumbnails. |

## 💰 Membership & Affiliate Logic

### Membership Tier
- **Premium Membership:** 1,000 PKR / $10 / ₹800 (geo-detected currency).
- Unlocks: full course library, task marketplace access, affiliate dashboard, 5-level network tree.

### Affiliate Payout Structure (5 Levels)
When a new member activates, the platform distributes membership revenue up the referral chain:
| Level | Payout | Who |
|---|---|---|
| L1 (Direct Sponsor) | 200 PKR | The person who invited the new member |
| L2 | 100 PKR | Sponsor's sponsor |
| L3 | 100 PKR | L2's sponsor |
| L4 | 100 PKR | L3's sponsor |
| L5 | 50 PKR | L4's sponsor |
| **Total Distributed** | **550 PKR** | |
| **Platform Retains** | **450 PKR** | |

### Binary Pair Match Bonus
- **Parent placement:** Each node has a Left and Right leg.
- **Pair Match:** When a node has BOTH Left and Right children active → **300 PKR** (150L + 150R) paid to that node.
- **Structure:** BFS auto-placement. Left before Right, level by level.

### Wallet System
- All earnings credited to in-platform wallet.
- Withdrawal minimum: 500 PKR.
- Withdrawal methods: JazzCash, EasyPaisa, Nayapay, Sadapay (PK); UPI, GPay (IN); Binance Pay, USDT, BTC (global).

## 🔐 Authentication & Security Flow
1. **Signup:** Email + password, or Google OAuth (NextAuth v5).
2. **Referral Capture:** Optional `?ref=CODE` URL parameter → locks `sponsor_id`.
3. **Deposit Page (auto-popup on signup):**
   - Shows local payment methods based on user's IP geolocation.
   - User selects method → enters transaction ID → uploads receipt (UploadThing).
   - Status: `PENDING`. Account inactive until admin verifies.
4. **Admin Verification:** Admin panel → Payments → verify deposit → account activated → affiliate payouts triggered via BullMQ.
5. **2FA Setup:**
   - Settings → Security → "Link Phone for 2FA".
   - Enters phone → Resend sends OTP → verifies → TOTP QR generated for Google Authenticator.

## 🖥️ Public Pages
- `/` — Landing page (Hero, How it works, Features, Testimonials, FAQ, CTA)
- `/join` — Signup with referral code capture
- `/login`, `/register`
- `/about`, `/privacy`, `/terms`, `/refund`, `/dmca`, `/contact`
- `/blog` + `/blog/[slug]` — 30+ SEO articles (MDX)

## 🧑‍💼 User Dashboard (`/dashboard`)
1. **Overview:** Stat cards (Total Team, Direct Referrals, Wallet Balance, Active Pair Count). Recharts line graph. Recent activity table.
2. **Network:** Interactive binary tree (react-d3-tree + React Bits). 5 levels visible, collapsible. Active = Lime ring, Inactive = Dim gray.
3. **Wallet:** Balance card, Withdraw/Deposit modals, Transaction ledger (TanStack Table).
4. **Tasks:** Grid of task cards, proof upload modal (UploadThing).
5. **Courses:** Course library grid, MDX lesson viewer, progress tracker.
6. **Settings:** Profile, Security (2FA), KYC upload, Referral link.

## 🛡️ Admin Panel (`/admin`)
1. **Overview:** Real-time stats (Users, Deposits, Withdrawals, Net Margin). Recharts area chart.
2. **Customers:** TanStack Table. Edit modal (Add/Remove funds, Suspend, Promote to Agent/Admin).
3. **Payments:** Gateway toggle switches (JazzCash, EasyPaisa, UPI, Binance). Pending deposit approvals list.
4. **Settings:** Inputs to change L1-L5 bonuses, Pair Bonus, Withdrawal minimums. Payout gate toggle.
5. **Admins:** List of admins, add/remove.
6. **Agents:** List of agents with performance stats.

## 🗄️ Database Schema (Prisma)
*(Omitted for brevity, included in backend prompt)*

## 📦 Deployment
- **VPS:** Ubuntu 24.04, Docker, Nginx, Cloudflare DNS.
- **docker-compose.yml:** Postgres 16, Redis 7, web (3000), api (4000).
- **venaxa.xyz:**


Your key — store this now
Q5hc6jtBjwC86bZM7BHRrMErjyW5isgrnaNqr7ukzCJVZqhH
That passphrase is the only way to open the archive. It is not in the repo, not in the VPS, not in this machine's files — I shredded every plaintext copy. If it's lost, the data is gone.
