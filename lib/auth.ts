import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { describeDatabaseError } from "@/lib/db-url";

const isHttps = (process.env.NEXTAUTH_URL || "").startsWith("https://");
// SameSite=None + Secure lets the session cookie work when the app runs inside an iframe (for example a preview panel).
const cookieSameSite = isHttps ? "none" : "lax";
const sessionCookieName = isHttps ? "__Secure-next-auth.session-token" : "next-auth.session-token";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  cookies: {
    sessionToken: {
      name: sessionCookieName,
      options: { httpOnly: true, sameSite: cookieSameSite, path: "/", secure: isHttps },
    },
    callbackUrl: {
      name: isHttps ? "__Secure-next-auth.callback-url" : "next-auth.callback-url",
      options: { sameSite: cookieSameSite, path: "/", secure: isHttps },
    },
    csrfToken: {
      name: isHttps ? "__Host-next-auth.csrf-token" : "next-auth.csrf-token",
      options: { httpOnly: true, sameSite: cookieSameSite, path: "/", secure: isHttps },
    },
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        try {
          const user = await prisma.user.findUnique({ where: { email: credentials.email.trim().toLowerCase() } });
          if (!user) return null;
          const isValid = await bcrypt.compare(credentials.password, user.password);
          if (!isValid) return null;
          return { id: user.id, name: user.name, email: user.email, businessName: user.businessName };
        } catch (error) {
          console.error("[auth] sign-in failed:", error);
          throw new Error(describeDatabaseError(error) || "Sign-in is temporarily unavailable. Try again.");
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.businessName = (user as { businessName?: string }).businessName;
      }
      return token;
    },
    session({ session, token }) {
      if (token && session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { businessName?: string }).businessName = token.businessName as string;
      }
      return session;
    },
  },
  pages: { signIn: "/login" },
  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
};
