import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { getDatabase } from "@/db";
import {
  authAccount,
  authSession,
  authUser,
  authVerification
} from "@/db/schema";

export function assertAuthEnvironment() {
  if (process.env.NODE_ENV === "production") {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be configured in production.");
    if (!process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32) {
      throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters in production.");
    }
  }
}

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET || "local-development-secret-change-before-deployment-000000",
  database: drizzleAdapter(getDatabase(), {
    provider: "pg",
    schema: {
      user: authUser,
      session: authSession,
      account: authAccount,
      verification: authVerification
    }
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60
    }
  },
  plugins: [
    admin(),
    nextCookies()
  ]
});
