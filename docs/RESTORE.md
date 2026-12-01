# Restoring Venaxa on a new server

The live site, its database and its uploaded receipts are archived in
`backups/venaxa-live-data-<date>.tar.gz.gpg`.

That archive is encrypted with AES-256-CBC (PBKDF2, 600k iterations). The
passphrase is **not** stored anywhere in this repository — it was handed over
separately. Without it the archive cannot be opened; with it, the new server can
be an exact copy of the old one.

## What is inside

| File | Purpose |
| --- | --- |
| `venaxa.dump` | `pg_dump` custom format — the normal way to restore |
| `venaxa.sql.gz` | Same data as plain SQL, for inspection |
| `globals.sql` | Roles and globals |
| `row-counts.tsv` | Row counts at backup time, to verify the restore |
| `pgdata-volume.tar.gz` | Raw `$PGDATA` from Postgres 18 — exact physical restore |
| `uploads.tar.gz` | Uploaded deposit receipts (`/app/public/uploads`) |
| `env.production` | Real runtime environment (secrets included) |
| `letsencrypt.tar.gz` | TLS certificates and renewal config |
| `compose-config.tar.gz` | Compose file, Dockerfile, nginx, prisma, scripts |
| `host-crontab.txt` | Nightly backup cron |

## 1. Decrypt

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 \
  -in venaxa-live-data-<date>.tar.gz.gpg \
  -out venaxa-live-data.tar.gz

tar -xzf venaxa-live-data.tar.gz -C ./venaxa-data
```

Check it against the published digest before trusting it:

```bash
sha256sum venaxa-live-data.tar.gz
```

## 2. Get the code

```bash
git clone git@github.com:ZenHamza/Venaxa.git /opt/venaxa
cd /opt/venaxa
cp /path/to/venaxa-data/env.production .env.production
ln -sf .env.production .env
```

## 3a. Restore the database — logical (recommended)

```bash
docker volume create venaxa_pgdata
docker compose up -d postgres
sleep 10
docker compose exec -T postgres pg_restore -U venaxa -d venaxa --clean --if-exists \
  < /path/to/venaxa-data/venaxa.dump
docker compose exec -T postgres psql -U venaxa -d venaxa -f /dev/stdin < /path/to/venaxa-data/globals.sql
```

## 3b. Restore the database — physical (exact copy)

Only works with the same Postgres major version (18).

```bash
docker volume create venaxa_pgdata
docker run --rm -v venaxa_pgdata:/var/lib/postgresql -v "$PWD":/b alpine \
  sh -c 'cd /var/lib/postgresql && tar -xzf /b/venaxa-data/pgdata-volume.tar.gz'
```

## 4. Uploads, certificates, stack

```bash
docker run --rm -v venaxa_uploads:/app/public/uploads -v "$PWD":/b alpine \
  sh -c 'cd /app/public/uploads && tar -xzf /b/venaxa-data/uploads.tar.gz'
sudo tar -xzf venaxa-data/letsencrypt.tar.gz -C /etc
docker compose up -d --build
```

Point the domain's A record at the new server, then confirm:

```bash
curl -fsS https://venaxa.xyz/api/health
```

## 5. Verify the restore

Compare against `row-counts.tsv`:

```sql
SELECT count(*) FROM "User";
SELECT count(*) FROM "Deposit";
SELECT count(*) FROM "Transaction";
SELECT sum("walletBalance") FROM "User";
```

The wallet total must equal the sum of completed `Transaction` amounts. If it
does not, stop and compare with `row-counts.tsv` before letting anyone log in.

## 6. Afterwards

- Rotate every secret in `env.production`: `POSTGRES_PASSWORD`, `AUTH_SECRET`,
  `NEXTAUTH_SECRET`, the Google OAuth client, `RESEND_API_KEY`.
- Re-issue TLS certificates on the new host rather than reusing old keys.
- Delete this archive from any machine that no longer needs it.
