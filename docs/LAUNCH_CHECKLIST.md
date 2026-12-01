# Venaxa launch checklist

Status as of the current deployment. Tick items only when verified on the live site.

## Hosting and domain

- [x] `https://venaxa.xyz` returns 200
- [x] `www.venaxa.xyz` resolves and serves the same site
- [x] HTTP → HTTPS 301 redirect
- [x] Let's Encrypt certificate installed (`/etc/letsencrypt/live/venaxa.xyz`)
- [x] `certbot.timer` enabled (renews automatically, nginx reload hook installed)
- [ ] Firewall review: only 22, 80, 443 open (ufw configured; re-check after any new service)
- [ ] DNS: keep the A record pointed at `<your-server-ip>`; no proxy layer in use

## Containers

- [x] `docker compose ps` shows postgres (healthy), redis (healthy), web, worker, nginx
- [x] All services set to `restart: unless-stopped`
- [x] Uploads persisted in the `venaxa_uploads` volume
- [ ] `docker compose logs web` free of repeated errors after 24h
- [ ] `docker compose logs worker` shows `[payout-worker] listening` and no crash loop

## Environment (`/opt/venaxa/.env.production`, chmod 600)

- [x] `AUTH_SECRET` / `NEXTAUTH_SECRET` generated (32-byte random)
- [x] `AUTH_URL` / `NEXTAUTH_URL` = `https://venaxa.xyz`
- [x] `POSTGRES_PASSWORD` generated
- [x] `PAYOUT_QUEUE_ENABLED=true` with Redis reachable
- [x] Google OAuth client ID/secret set
- [ ] Google Console redirect URI = `https://venaxa.xyz/api/auth/callback/google`
- [ ] Resend/email provider configured (not needed until password reset is built)
- [ ] Rotate the admin password after handover (Settings → Security)

## Database

- [x] PostgreSQL 18 container, **external** volume `venaxa_pgdata` — `docker compose down -v` cannot delete it
- [x] `deploy.sh` takes a `pg_dump` backup before every migration
- [x] `prisma db seed` is create-only for settings and courses; it can no longer overwrite live payouts or course edits
- [x] Migrations applied (`docker compose run --rm migrate`)
- [x] Nightly backup at 03:15 to `/var/backups/venaxa/`, 14-day retention
- [ ] Restore drill completed once (`gunzip -c db-*.sql.gz | psql`)
- [ ] Off-server copy of backups (object storage) configured

## Payments

- [x] Deposit methods seeded (JazzCash, EasyPaisa, UPI, Binance Pay)
- [ ] Receiving account **number** entered for every enabled deposit method
- [ ] Receiving account **owner name** entered for every enabled deposit method
- [ ] Withdrawal rails reviewed (Settings → Payments → Withdrawal methods)
- [x] KYC gate blocks withdrawals until approved
- [ ] Test deposit end-to-end in production (submit → approve → active → balance 0)
- [ ] Test withdrawal end-to-end (request → mark paid / reject + refund)

## Content and SEO

- [x] 5 original blog posts
- [ ] 25 SEO articles published (in progress)
- [x] Sitemap includes posts with `lastmod`
- [x] robots.txt allows public pages, disallows `/dashboard`, `/admin`, `/deposit`, `/api`
- [x] Canonical URLs, OpenGraph and Twitter cards on blog posts
- [x] Article JSON-LD on every post
- [ ] Google Search Console property verified, sitemap submitted
- [ ] Bing Webmaster Tools submitted
- [ ] Cover images generated from `content/image-prompts.md` and `coverImage` updated

## Compliance pages

- [x] `/privacy`, `/terms`, `/refund`, `/dmca`, `/about`, `/contact` live
- [ ] `/cookies` page (deferred with the AdSense work)
- [ ] Cookie consent banner (deferred with the AdSense work)
- [x] Footer links resolve (no 404s)

## Auth and security

- [x] Credentials + Google sign-in merge on email
- [x] 2FA (TOTP + recovery codes) available in Settings → Security
- [x] KYC submission and admin review
- [x] Suspended accounts lose access on the next request
- [ ] Rate limiting on login/register (recommended before paid traffic)
- [ ] Admin accounts reviewed; demote anyone who should not have access

## Analytics and monitoring

- [x] Google Tag Manager `GTM-WPRBGMPC` installed site-wide
- [ ] Uptime monitor on `https://venaxa.xyz/api/health` (endpoint not built yet)
- [ ] Error alerting (Sentry or equivalent) — optional
- [ ] Backup failure alert

## Pre-announcement

- [ ] Homepage copy reflects the real course count (currently advertises 30+)
- [ ] Testimonials replaced with real member quotes (current ones are placeholders)
- [ ] Support inbox (`support@venaxa.xyz`) monitored
- [ ] Terms reviewed by a lawyer for the affiliate/pair-bonus structure
- [ ] AdSense application (only after traffic, on request)
