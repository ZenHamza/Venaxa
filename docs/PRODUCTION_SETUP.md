# Venaxa — production setup (VPS)

Live at **https://venaxa.xyz** (<your-server-ip>). Everything runs in Docker Compose.

## Stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (standalone) in `venaxa-web` |
| Database | **PostgreSQL 18** (`postgres:18-alpine`), named volume `venaxa_pgdata` |
| ORM / migrations | Prisma 7 (`prisma migrate deploy` in the `migrate` service) |
| Queue | Redis 7 + the `worker` service for activation/payout jobs |
| Proxy / TLS | nginx 1.27 + Let's Encrypt (auto-renew via certbot timer) |
| Uploads | Docker volume `venaxa_uploads` → `/app/public/uploads` |

## Common commands (run on the VPS, in `/opt/venaxa`)

```bash
sudo docker compose ps                 # what's running
sudo docker compose logs -f web        # app logs
sudo docker compose logs -f worker     # queue logs
sudo docker compose run --rm migrate   # apply new migrations
sudo ./deploy.sh                       # rebuild + migrate + restart
```

Back up the database:

```bash
sudo docker compose exec -T postgres pg_dump -U venaxa venaxa | gzip > ~/venaxa-$(date +%F).sql.gz
```

## 1. Google sign-in (one account for email + Google)

Google is hidden on the login page until credentials exist.

1. <https://console.cloud.google.com> → **APIs & Services → OAuth consent screen**
   - User type: External
   - App name: Venaxa, support email: support@venaxa.xyz
   - Authorised domains: `venaxa.xyz`
   - Scopes: `email`, `profile`
2. **Credentials → Create credentials → OAuth client ID → Web application**
   - Authorised JavaScript origin: `https://venaxa.xyz`
   - Authorised redirect URI: `https://venaxa.xyz/api/auth/callback/google`
3. Put the two values in `/opt/venaxa/.env.production`:

```
GOOGLE_CLIENT_ID=...apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=...
```

4. Restart: `sudo docker compose up -d web`

**Merging:** accounts are matched on the lower-cased email. A member who registered
with a password and later presses “Continue with Google” lands on the **same** user row
(their balance, network and history are kept). A member who signed up with Google can
set a password in **Settings → Security** and then sign in both ways.

## 2. Deposit methods (where members send money)

**Admin → Payments → Deposit methods.**

- **Add method** — name, region, currency, price, account label, receiving account,
  transaction-ID hint. It appears on `/deposit` immediately.
- **Edit** — change the receiving account or price.
- **Switch** — hide a method without deleting it.
- **Delete** — only for methods with no deposit history.

Members see exactly these rows; the admin card and `/deposit` read the same table.

**Withdrawal methods** are the separate switch grid below: those control the payout
rails a member can request (JazzCash, EasyPaisa, NayaPay, SadaPay, UPI, GPay, Binance,
USDT, BTC).

## 3. Two-factor authentication

Member: **Settings → Security → Set up 2FA** → scan the QR with Google Authenticator /
Authy / 1Password → enter the 6-digit code → save the 8 recovery codes.

Sign-in then becomes: password → 6-digit code (or a recovery code). The login page
asks for the code automatically.

## 4. KYC

Member: **Settings → Verification** → legal name, date of birth, document type/number,
front (and optional back) of the document, selfie.

Admin: **Admin → KYC review** → open the documents → **Approve** or **Reject** with a
reason (the member sees the reason and can resubmit).

Withdrawals are blocked until KYC is approved. Admins are exempt.

## 5. Course unlock, tasks and wallet activation

A member opens **Dashboard → Courses → Open course**. If membership is not active, the
page offers “Pay PKR 1,000 from wallet” — the debit and the activation run together, and a
failed activation refunds the balance. The public `/courses/[slug]` page is session-aware:
signed-out visitors see “Create an account”, signed-in members see “Unlock” or
“Continue learning”. The task marketplace is gated the same way.

## 6. Withdrawals and KYC

Members must be **KYC approved** before requesting a withdrawal (admins are exempt):
the wallet shows a locked banner and the server rejects the action regardless of the UI.

The withdraw form now asks for the **account holder name** as well as the number, so the
admin can match them. Requests appear in **Admin → Withdrawals** with method, name,
number, amount and member. “Mark as paid” closes the request; “Reject and refund” puts the
held money back in the member's wallet.

## 7. Customer status from the list

**Admin → Customers** has a one-click suspend / reactivate button on every row (server
refuses to suspend you or the last active admin). Suspension takes effect on the member's
next request, even if they are already signed in.

## 8. Google Tag Manager

Container `GTM-WPRBGMPC` is installed in `app/layout.tsx` (script + `<noscript>`), so it
loads on every route. Add tags inside the GTM UI — no redeploy needed.

## 6. Environment file

`/opt/venaxa/.env.production` (chmod 600). Generated secrets:

- `AUTH_SECRET` / `NEXTAUTH_SECRET`
- `POSTGRES_PASSWORD`
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` (used only by `prisma db seed`)

Rotating the admin password: change it in the DB or re-run the seed after editing
`ADMIN_PASSWORD`; the seed no longer overwrites an existing password on update.
