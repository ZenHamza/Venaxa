import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      isAdmin: boolean;
      isAgent: boolean;
      isActive: boolean;
      isSuspended: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    isAdmin?: boolean;
    isAgent?: boolean;
    isActive?: boolean;
    isSuspended?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    isAdmin: boolean;
    isAgent: boolean;
    isActive: boolean;
    isSuspended: boolean;
  }
}
