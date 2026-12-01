import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { generateSecret, generateURI, verifySync } from "otplib";

const ISSUER = "Venaxa";

/** Fresh base32 secret for a new authenticator entry. */
export function createTotpSecret(): string {
  return generateSecret();
}

/** otpauth:// URI that authenticator apps turn into a QR code. */
export function totpUri(email: string, secret: string): string {
  return generateURI({ issuer: ISSUER, label: email, secret });
}

/** Six-digit TOTP check, tolerant of spaces users copy from messages. */
export function verifyTotp(secret: string, token: string): boolean {
  const code = token.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code)) return false;
  try {
    return verifySync({ secret, token: code }).valid;
  } catch {
    return false;
  }
}

/** Human-friendly recovery codes, e.g. "4F2K-9QMD". */
export function createBackupCodes(count = 8): string[] {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: count }, () => {
    const raw = Array.from({ length: 8 }, () => alphabet[crypto.randomInt(alphabet.length)]).join("");
    return `${raw.slice(0, 4)}-${raw.slice(4)}`;
  });
}

export async function hashBackupCodes(codes: string[]): Promise<string[]> {
  return Promise.all(codes.map((code) => bcrypt.hash(normalizeBackupCode(code), 10)));
}

export function normalizeBackupCode(code: string): string {
  return code.replace(/[^a-z0-9]/gi, "").toUpperCase();
}

/**
 * Checks a recovery code against the stored hashes and returns the index that matched,
 * or -1. The caller removes the used hash so a code can never be replayed.
 */
export async function matchBackupCode(hashed: string[], code: string): Promise<number> {
  const candidate = normalizeBackupCode(code);
  if (candidate.length !== 8) return -1;
  for (let i = 0; i < hashed.length; i += 1) {
    if (await bcrypt.compare(candidate, hashed[i])) return i;
  }
  return -1;
}
