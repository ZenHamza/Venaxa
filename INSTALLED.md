# Installed — MM workspace

Generated 2026-11-19.

## 1. Skill sources

All GitHub skill repos live at `/home/kali/claude-skill-sources/<repo>` and are
registered into the agent by symlink under `/home/kali/.claude/skills/`.

| # | Requested | Location | Registered skills |
|---|---|---|---|
| 1 | Superpowers | `superpowers/` | 15 (`brainstorming`, `writing-plans`, `executing-plans`, `systematic-debugging`, `test-driven-development`, `using-git-worktrees`, ...) |
| 2 | Ponytail | `ponytail/` | 6 (`ponytail`, `ponytail-audit`, `-review`, `-debt`, `-gain`, `-help`) |
| 3 | Addy Osmani Skills | `agent-skills/` | 26 (`frontend-ui-engineering`, `security-and-hardening`, `api-and-interface-design`, `performance-optimization`, ...) |
| 4 | Caveman | `caveman/` | 22 (`caveman`, `cavecrew`, `investigate-first`, `lean-build`, `migration`, `safe-refactor`, `surgical-patch`, `verify-and-stop`, ...) |
| 5 | Awesome Claude Skills | `awesome-claude-skills/` | 28 top-level (`artifacts-builder`, `mcp-builder`, `canvas-design`, `theme-factory`, `skill-creator`, ...) |
| 6 | UI UX Pro Max | `ui-ux-pro-max-skill/` | 1 (`ui-ux-pro-max`) |
| 7 | Impeccable | `impeccable/` | 1 (`impeccable`) |
| 8 | Taste Skill | `taste-skill/` | 1 (`taste-skill`) |
| 9 | Hallmark | `hallmark/` | 1 (`hallmark`) |
| 10 | Awesome DESIGN.md | `awesome-design-md/` | — reference collection of DESIGN.md examples |
| 11 | Google DESIGN.md | `design.md/` | 4 (`agent-dx-cli-scale`, `ink`, `tdd`, `typed-service-contracts`) |
| 12 | Open Design | `open-design/` | — design-system app / plugin platform |
| 13 | React Bits | `react-bits/` | — component source (Vite/React) |
| 14 | GSAP Skills | `gsap-skills/` | 8 (`gsap-core`, `-timeline`, `-scrolltrigger`, `-react`, `-plugins`, `-performance`, `-utils`, `-frameworks`) |
| 15 | Scroll World | `scroll-world/` | 1 (`scroll-world`) |
| 16 | Canvas UI | — | website only (`canvasui.dev`), not a git repo |
| 17 | Emil Kowalski Skills | `skills/` | 20 (`animate`, `gestures`, `apple-design`, `emil-design-eng`, `review-animations`, ...) |
| 18 | Graphify | `graphify/` | 1 (`graphify`, copied into skills dir) |
| 19 | Understand Anything | `Understand-Anything/` | 9 (`understand`, `-chat`, `-diff`, `-domain`, `-explain`, `-dashboard`, ...) |
| 20 | Archify | `archify/` | 4 (`archify`, `-review`, `-tuning`, `simplify-codebase`, `test-value`) |
| 21 | Open SEO | `open-seo/` | 24 (`seo-audit`, `keyword-research`, `link-prospecting`, `local-seo`, ...) |
| 22 | Perchance | — | website only (`perchance.org`), not a git repo |

All 20 cloned repos were fast-forwarded to their latest commit on 2026-11-19.

## 2. Libraries — `/home/kali/Desktop/WebHost/MM`

`npm install` completed; 534 packages, `node_modules` ≈ 1.1 GB.

| Requested | Package(s) | Version |
|---|---|---|
| Next.js | `next` | 16.4.6 |
| React | `react`, `react-dom` | 19.3.1 |
| TypeScript | `typescript` | 7.0.2 |
| Tailwind CSS | `tailwindcss`, `@tailwindcss/postcss`, `postcss` | 4.3.5 / 8.5.33 |
| Framer Motion | `motion` | 14.14.0 |
| Radix UI | `radix-ui`, `@radix-ui/react-slot` | 1.8.1 / 1.5.0 |
| Lucide Icons | `lucide-react` | 1.76.0 |
| shadcn/ui | `shadcn` (CLI) + `class-variance-authority`, `clsx`, `tailwind-merge` | 4.23.0 |
| Supabase | `@supabase/supabase-js` | 2.119.2 |
| Prisma | `prisma`, `@prisma/client` | 7.10.1 / 7.10.1 |
| Drizzle ORM | `drizzle-orm`, `drizzle-kit` | 0.45.4 / 0.31.11 |
| NextAuth | `next-auth` | 4.24.15 |
| Stripe Node | `stripe` | 23.2.0 |
| Resend | `resend` | 6.39.0 |
| UploadThing | `uploadthing`, `@uploadthing/react` | 7.7.4 / 7.3.3 |
| Aceternity UI | — | copy-paste components, shadcn-CLI compatible |
| Magic UI | — | copy-paste components, shadcn-CLI compatible |

## 3. Verified

- `esbuild --version` → 0.25.12
- `prisma --version` → CLI 7.10.1, client 7.10.1, engines present
- No broken symlinks under `~/.claude/skills`
- All 20 source repos clean (`git status --porcelain` empty)
