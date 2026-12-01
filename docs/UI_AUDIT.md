# Venaxa UI Audit — Prompt 16

**Date:** 2026-11-20
**Environment:** Next.js 16.4.6 (`next start`, production build) on `http://localhost:3000`
**Database:** system PostgreSQL 18 (`postgresql@18-main`), database `venaxa`, 3 migrations applied, seed loaded (1 admin, 1 Settings row, 8 courses)
**Browser:** Google Chrome (headless, Playwright 1.65.1). Touch contexts (`hasTouch` + `isMobile`) at 375×812, 414×896, 768×1024; mouse context at 1440×900.
**Coverage:** 18 routes × 4 viewports = **72 checks**. Authenticated as `admin@venaxa.com`; every protected route returned 200.

Screenshots and raw measurements: `docs/audit/` (`results-touch.json`, `*.png`).

> Route naming: the product calls them `/dashboard/overview` and `/admin/overview`. The app routes are `/dashboard` and `/admin` (the overview is the index page). This audit checked the real routes.

---

## 1. Executive summary

| Severity | Count | Fixed in this pass |
|---|---|---|
| **High** | **1** | **1** (error boundaries) |
| **Med** | **4** | 0 (left for review) |
| **Low** | **5** | 0 (left for review) |

**What passed across all 72 checks:**

- Every route returned **HTTP 200**.
- **0 horizontal overflow** at 375 / 414 / 768 / 1440.
- **0 console errors**, **0 uncaught page errors**.
- **0 broken images**, **0 images missing `alt`**.
- **0 truly unlabeled controls** (the only matches were `aria-hidden`, `tabindex="-1"` hidden inputs inside Radix/file-dropzone internals).
- Focus is handled globally, not per component: one `:focus-visible` rule in `app/globals.css` gives every control a 2px lime outline with a 2px offset.
- The type scale is enforced at the theme level; there are **0 arbitrary/off-scale font sizes**.

**The "~140 spacing / ~18 font" findings from the partial scan did not reproduce.** The measured inventory is below, item by item.

---

## 2. Claimed vs. measured

| Claim | Measured | Evidence |
|---|---|---|
| ~140 half-step spacing classes (e.g. `p-[13px]`, `gap-[6px]`) | **20** half-step utilities, **0** arbitrary half-step pixel values. All use Tailwind's 2px sub-grid (`gap-1.5` = 6px, `gap-2.5` = 10px, `right-3.5` = 14px). | Full list in §5. `grep -rnE '\b(...)-[0-9]+\.5\b'` |
| ~18 off-scale font sizes (11px, 15px, 28px) | **0** arbitrary text sizes. `@theme { --text-*: initial; }` clears the default scale and redefines 12/14/16/20/24/32/48/64. | `app/globals.css:47-62`; `grep -rnE 'text-\[[0-9.]+(px\|rem)\]'` → 0 |
| Lime `#C6F432` on white (~1.6:1) | **0** lime-on-light occurrences. Lime is only used on `#0B0B0C` / `#1A1A1C`. Measured 15.35:1 and 13.56:1. | §7 contrast table |
| Missing focus rings | **Not missing.** One global rule covers all interactive elements; Radix menu/select items use `focus:bg-accent`; the lime CTA banner overrides `--ring` to ink so the outline stays visible. | `app/globals.css:192-199`, `app/page.tsx:367-368`, `select.tsx:86`, `dropdown-menu.tsx:60` |

---

## 3. Full findings table

| # | Location | Issue | Severity | Proposed fix | Status |
|---|---|---|---|---|---|
| 1 | App-wide | No `error.tsx` boundary existed; a server error fell through to Next's generic 500 screen and dropped the dashboard/admin shell. | **High** | Add root + dashboard + admin error boundaries with retry and a way back. | **Fixed** (`app/error.tsx`, `app/(dashboard)/error.tsx`, `app/(admin)/error.tsx`) |
| 2 | `/dashboard/network`, `/dashboard/tasks`, `/admin/admins`, `/admin/agents`, `/courses` | Dynamic routes have no `loading.tsx`; navigation waits on the server with no pending UI. (`/dashboard`, `/dashboard/wallet`, `/admin`, `/admin/payments`, `/admin/customers`, `/admin/settings`, `/deposit` already have one.) | Med | Add route-level skeleton `loading.tsx` matching each page's layout. | Open |
| 3 | `/courses`, `/blog`, `/dashboard` ("View all"), `/admin` ("Review deposits"), `/courses/[slug]` ("All courses"), `/blog/[slug]` ("All articles"), landing header nav | Standalone text links are 20–34px tall on touch. Buttons already grow to 44px via `pointer-coarse`, and the `tap-target` utility exists but is only applied in 9 places. WCAG 2.2 AA's spacing exception likely applies; this is below the project's 44px standard. | Med | Add the existing `tap-target` utility to standalone text links (invisible hit-area expansion; no visual change). | Open |
| 4 | `/dashboard/network` at 375 | Tree node button is 20×36px. The tree is zoomable and the node opens a details sheet, so this is secondary, but it is under 44px. | Med | Give the node button a ≥44px transparent hit area (same `tap-target` pattern) or enforce a minimum node size at mobile zoom. | Open |
| 5 | `/dashboard/settings` | Renders the `PagePlaceholder`, not a settings UI. Feature gap (profile/security/2FA/KYC/referral link). | Med | Build the settings page in Prompt 13. Not a styling defect. | Open (deferred) |
| 6 | Wallet transaction table, customer table, task tabs (sort headers) | Sortable column headers are 24px tall. This meets WCAG 2.2 AA minimum (24×24) but is under the project's 44px standard. | Low | Increase header hit area or leave as-is; 24px is the legal AA floor. | Open |
| 7 | `/dashboard/wallet` at 375 | The filter tab row (`All / Deposits / Withdrawals / Bonuses`) is horizontally scrollable with the scrollbar hidden; "Bonuses" is clipped with no visual affordance. | Low | Add a fade/edge gradient or allow the tab row to wrap on very narrow screens. | Open |
| 8 | `/courses` cards | Course thumbnails reuse the blog cover SVGs; e.g. "Excel Basics" shows the "Micro-tasks" cover. Content mismatch, not a layout bug. | Low | Supply per-course thumbnails in `public/courses/` and update `Course.thumbnail`. | Open (content) |
| 9 | App-wide | No custom `not-found.tsx`; unknown routes use Next's default 404. | Low | Add a branded 404 using the existing `EmptyState` pattern. | Open |
| 10 | App-wide | 20 half-step spacing utilities. All are on the 2px sub-grid and consistent with the design tokens; no arbitrary `p-[13px]`/`gap-[6px]` values. | Low | None required. Do not "round to 4px" — that would move intentional 6px/10px icon alignment. | No action |

---

## 4. Route matrix (all 72 checks)

`status / horizontal-overflow px / console+page errors`

| Route | 375 | 414 | 768 | 1440 |
|---|---|---|---|---|
| `/` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/dashboard` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/dashboard/network` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/dashboard/wallet` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/dashboard/tasks` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/dashboard/courses` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/dashboard/settings` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/admin` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/admin/customers` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/admin/payments` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/admin/settings` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/admin/admins` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/admin/agents` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/deposit` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/courses` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/courses/freelancing-101` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/blog` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |
| `/blog/freelancing-pakistan-zero-investment` | 200/0/0 | 200/0/0 | 200/0/0 | 200/0/0 |

**Visual bugs / broken layouts:** none. Tables with `min-w-[560–960px]` are wrapped in `overflow-x-auto`, so the page itself never overflows. The only clipping is the intentional, scrollable wallet tab row (#7).

**Console errors:** none on any route, including the landing page animations, MDX blog/course pages, the network SVG tree, and the Recharts charts.

---

## 5. Spacing inventory (actual: 20 half-step utilities)

Every occurrence, with location:

| File:line | Class |
|---|---|
| `app/blog/page.tsx:62` | `gap-1.5` |
| `app/blog/[slug]/page.tsx:53` | `px-1.5`, `py-0.5` (inside an MDX prose selector) |
| `app/blog/[slug]/page.tsx:94` | `gap-1.5` |
| `app/courses/page.tsx:74` | `gap-1.5` |
| `app/courses/[slug]/page.tsx:96` | `gap-1.5` |
| `app/courses/[slug]/page.tsx:128` | `gap-1.5` |
| `app/courses/[slug]/page.tsx:138` | `gap-2.5` |
| `app/courses/[slug]/page.tsx:140` | `gap-2.5` |
| `app/courses/[slug]/page.tsx:155` | `gap-1.5` |
| `components/ui/select.tsx:91` | `right-2.5` |
| `components/ui/switch.tsx:14` | `-inset-2.5` (the deliberate 44px touch hit area) |
| `components/ui/form-alert.tsx:19` | `mt-0.5` |
| `components/auth/RegisterForm.tsx:182` | `left-3.5` |
| `components/deposit/ActivationForm.tsx:206` | `right-3.5` |
| `components/dashboard/wallet/WithdrawDialog.tsx:180` | `left-3.5` |
| `components/dashboard/wallet/DepositDialog.tsx:219` | `right-2.5`, `top-2.5` |
| `components/dashboard/wallet/DepositDialog.tsx:267` | `right-3.5` |
| `components/dashboard/network/NetworkTree.tsx:402` | `-top-2.5` |

These are icon/text optical alignments on a 2px sub-grid. There are **no** `p-[13px]`, `gap-[6px]`, `mt-[7px]` or similar arbitrary half-step values in the codebase.

---

## 6. Typography inventory (actual)

The theme clears Tailwind's default scale and defines one ladder:

| Token | Size | Line height |
|---|---|---|
| `text-xs` | 12px | 16px |
| `text-sm` | 14px | 20px |
| `text-base` | 16px | 24px |
| `text-xl` | 20px | 28px |
| `text-2xl` | 24px | 32px |
| `text-3xl` | 32px | 40px |
| `text-5xl` | 48px | 1.05 |
| `text-6xl` | 64px | 1.05 |

Usage: `text-sm` 144, `text-xs` 143, `text-3xl` 39, `text-base` 37, `text-xl` 27, `text-2xl` 24, `text-5xl` 8, `text-6xl` 5. **Off-scale sizes: 0.**

---

## 7. Contrast (measured, WCAG 2.x formula)

| Pair | Ratio | Verdict |
|---|---|---|
| `#FFFFFF` on `#0B0B0C` | 19.67:1 | AAA |
| `#8B8B93` (muted) on `#0B0B0C` | 5.82:1 | AA |
| `#8B8B93` (muted) on `#1A1A1C` | 5.14:1 | AA |
| `#C6F432` (lime) on `#0B0B0C` | 15.35:1 | AAA |
| `#C6F432` (lime) on `#1A1A1C` | 13.56:1 | AAA |
| `#FF8A8D` (danger text) on `#1A1A1C` | 7.67:1 | AAA |
| `#6B6B73` (input border) on `#1A1A1C` | 3.29:1 | Passes 3:1 UI boundary (1.4.11) |
| `#C6F432` on `#FFFFFF` | 1.28:1 | **Not used anywhere** |
| `#FFFFFF` on `#C6F432` | 1.28:1 | **Not used** (lime surfaces use `#0B0B0C` text at 15.35:1) |

No lime text or icons sit on a light surface.

---

## 8. Focus

- One global rule: `:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }` (`app/globals.css:196`).
- `--ring` is lime on dark. The lime CTA panel overrides `--ring` to ink (`app/page.tsx:368`) so the outline is visible on lime.
- `SelectItem` and `DropdownMenuItem` use `outline-none` + `focus:bg-accent` (roving highlight) because an outline clips inside the menu. That is a visible focus indicator.
- Dialog/Sheet panels use `outline-none` on the panel; focus moves to the first focusable control inside, which receives the global outline.
- No interactive element was found without a visible focus state.

---

## 9. Tap targets (touch contexts, 375/414/768)

**Pass with the existing system:**

- Buttons: base class includes `pointer-coarse:min-h-11`; icon size adds `pointer-coarse:min-w-11` → 44×44 on touch.
- Switches: visual track is 44×24, but `before:absolute before:-inset-2.5` expands the hit area to 44×44.
- Text links marked `tap-target` (9 places) expand the touch hit area without moving layout.

**Below the project's 44px standard (see findings #3, #4, #6):**

- Standalone text links: 20–34px tall (`Preview course`, `Read article`, `View all`, `All courses`, `All articles`, landing nav at 768).
- Network tree node: 20×36px at 375.
- Table sort headers: 24px tall (meets WCAG 2.2 AA's 24px floor).

No hit target is below the WCAG 2.2 AA 24px floor except the 20px text links, which fall under the inline/spacing exception.

---

## 10. Loading, empty and error states

| Surface | Loading | Empty | Error |
|---|---|---|---|
| `/dashboard` | `loading.tsx` | chart "No earnings yet" | `(dashboard)/error.tsx` |
| `/dashboard/network` | **missing** | `EmptyState` ("Your team starts with you") | `(dashboard)/error.tsx` |
| `/dashboard/wallet` | `loading.tsx` | `EmptyState` in transactions | `(dashboard)/error.tsx` |
| `/dashboard/tasks` | **missing** | `EmptyState` ("No tasks right now") | `(dashboard)/error.tsx` |
| `/dashboard/courses` | **missing** | `EmptyState` (in the page) | `(dashboard)/error.tsx` |
| `/dashboard/settings` | **missing** | n/a (placeholder) | `(dashboard)/error.tsx` |
| `/admin` | `loading.tsx` | chart "No revenue yet" | `(admin)/error.tsx` |
| `/admin/customers` | `loading.tsx` | table empty behavior | `(admin)/error.tsx` |
| `/admin/payments` | `loading.tsx` | "All caught up." | `(admin)/error.tsx` |
| `/admin/settings` | `loading.tsx` | n/a | `(admin)/error.tsx` |
| `/admin/admins` | **missing** | table (always ≥1 admin) | `(admin)/error.tsx` |
| `/admin/agents` | **missing** | `EmptyState` | `(admin)/error.tsx` |
| `/deposit` | `loading.tsx` | n/a | root `error.tsx` |
| `/courses` | **missing** | "Courses are being prepared." | root `error.tsx` |
| `/courses/[slug]` | n/a (SSG) | n/a | root `error.tsx` |
| `/blog` | n/a (SSG) | n/a | root `error.tsx` |
| `/blog/[slug]` | n/a (SSG) | related-courses block hides when empty | root `error.tsx` |

---

## 11. High fixes applied

| File | Fix |
|---|---|
| `app/error.tsx` | Root error boundary: friendly message, digest reference, Retry (`reset`) and Home actions. `// AUDIT-FIX` marker at the top. |
| `app/(dashboard)/error.tsx` | Dashboard-scoped boundary; keeps the sidebar/topbar mounted and retries inside the content area. `// AUDIT-FIX`. |
| `app/(admin)/error.tsx` | Admin-scoped boundary; keeps the admin shell mounted. `// AUDIT-FIX`. |

No business logic, data fetching, or existing design file was changed.

---

## 12. Med / Low left for review

**Med**

1. Add `loading.tsx` to `/dashboard/network`, `/dashboard/tasks`, `/admin/admins`, `/admin/agents`, `/courses`.
2. Add the existing `tap-target` utility to standalone text links (`Preview course`, `Read article`, `View all`, `All courses`, `All articles`, landing nav).
3. Give the network tree node a ≥44px transparent hit area on touch.
4. Build `/dashboard/settings` (Prompt 13: profile, 2FA, KYC, referral link).

**Low**

5. Table sort headers are 24px tall (legal AA floor; below the project's 44px preference).
6. Wallet filter tabs clip/scroll on 375 with no affordance.
7. Course thumbnails reuse blog covers; some don't match the course topic (content task).
8. No custom `not-found.tsx`.
9. 20 half-step spacing utilities — intentional 2px sub-grid, no action recommended.
