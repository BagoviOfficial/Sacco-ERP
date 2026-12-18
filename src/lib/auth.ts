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

export const auth = betterAuth({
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
