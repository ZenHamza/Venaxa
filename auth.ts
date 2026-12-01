import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { newReferralCode } from "@/lib/referral";
import { matchBackupCode, verifyTotp } from "@/lib/two-factor";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
  /** TOTP code or recovery code, required only when the account has 2FA on. */
  code: z.string().trim().max(20).optional(),
});

async function uniqueReferralCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = newReferralCode();
    const existing = await prisma.user.findUnique({ where: { referralCode: code }, select: { id: true } });
    if (!existing) return code;
  }
  throw new Error("Could not allocate a referral code");
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
        if (!user?.passwordHash) return null;
        if (user.isSuspended) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        if (user.twoFactorEnabled) {
          if (!user.twoFactorSecret) return null;
          const code = parsed.data.code ?? "";
          let passed = verifyTotp(user.twoFactorSecret, code);

          if (!passed) {
            // A recovery code works once, then it is burned.
            const index = await matchBackupCode(user.backupCodes, code);
            if (index >= 0) {
              const remaining = user.backupCodes.filter((_, i) => i !== index);
              await prisma.user.update({ where: { id: user.id }, data: { backupCodes: remaining } });
              passed = true;
            }
          }

          if (!passed) return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.fullName,
          image: null,
          isAdmin: user.isAdmin,
          isAgent: user.isAgent,
          isActive: user.isActive,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "google") return true;

      const email = user.email?.trim().toLowerCase();
      if (!email) return false;

      let dbUser = await prisma.user.findUnique({ where: { email } });
      if (!dbUser) {
        dbUser = await prisma.user.create({
          data: {
            email,
            fullName: user.name?.trim() || email.split("@")[0],
            provider: "google",
            referralCode: await uniqueReferralCode(),
            isActive: false,
            onboarded: false,
          },
        });
      }
      if (dbUser.isSuspended) return false;

      user.id = dbUser.id;
      user.name = dbUser.fullName;
      user.isAdmin = dbUser.isAdmin;
      user.isAgent = dbUser.isAgent;
      user.isActive = dbUser.isActive;
      return true;
    },

    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.isAdmin = Boolean(user.isAdmin);
        token.isAgent = Boolean(user.isAgent);
        token.isActive = Boolean(user.isActive);
        token.isSuspended = Boolean(user.isSuspended);
        return token;
      }

      if (token.sub) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id ?? token.sub },
          select: { id: true, isAdmin: true, isAgent: true, isActive: true, isSuspended: true },
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.isAdmin = dbUser.isAdmin;
          token.isAgent = dbUser.isAgent;
          token.isActive = dbUser.isActive;
          token.isSuspended = dbUser.isSuspended;
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.isAdmin = token.isAdmin;
        session.user.isAgent = token.isAgent;
        session.user.isActive = token.isActive;
        session.user.isSuspended = token.isSuspended;
      }
      return session;
    },
  },
});
