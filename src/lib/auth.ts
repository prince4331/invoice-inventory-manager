import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const authSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;

if (!authSecret) {
  throw new Error(
    "Missing auth secret: set AUTH_SECRET or NEXTAUTH_SECRET in your environment variables."
  );
}

// In-memory rate limiter for login attempts
const loginAttempts = new Map<string, { count: number; blockedUntil: number }>();
const MAX_ATTEMPTS = 5;
const BLOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const WINDOW_DURATION_MS = 15 * 60 * 1000; // 15 minutes

function getRateLimitKey(email: string): string {
  return `login:${email.toLowerCase().trim()}`;
}

function isRateLimited(email: string): boolean {
  const key = getRateLimitKey(email);
  const entry = loginAttempts.get(key);
  if (!entry) return false;

  // Check if block has expired
  if (entry.blockedUntil > 0 && Date.now() > entry.blockedUntil) {
    loginAttempts.delete(key);
    return false;
  }

  return entry.blockedUntil > 0 && Date.now() <= entry.blockedUntil;
}

function recordFailedAttempt(email: string): void {
  const key = getRateLimitKey(email);
  const entry = loginAttempts.get(key);

  if (!entry) {
    loginAttempts.set(key, { count: 1, blockedUntil: 0 });
    return;
  }

  entry.count += 1;

  if (entry.count >= MAX_ATTEMPTS) {
    entry.blockedUntil = Date.now() + BLOCK_DURATION_MS;
  }
}

function resetAttempts(email: string): void {
  loginAttempts.delete(getRateLimitKey(email));
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "admin@example.com" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            return null;
          }

          // Rate limit check
          if (isRateLimited(credentials.email)) {
            console.error("Login blocked: too many failed attempts");
            return null;
          }

          const user = await prisma.user.findUnique({
            where: {
              email: credentials.email,
            },
          });

          if (!user) {
            recordFailedAttempt(credentials.email);
            return null;
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password,
            user.passwordHash
          );

          if (!isPasswordValid) {
            recordFailedAttempt(credentials.email);
            return null;
          }

          // Successful login — reset rate limit
          resetAttempts(credentials.email);

          return {
            id: user.id,
            email: user.email,
            name: user.name,
          };
        } catch (error) {
          console.error("Auth error:", error);
          return null;
        }
      }
    })
  ],
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
  },
  jwt: {
    maxAge: 8 * 60 * 60, // 8 hours
  },
  secret: authSecret,
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
};
