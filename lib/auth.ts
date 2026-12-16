import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { appendLoginLog, isEmailAllowed } from './system-sheet';

function isAdminEmail(email?: string | null): boolean {
  const userEmail = email?.trim().toLowerCase();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(userEmail && adminEmail && userEmail === adminEmail);
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  pages: {
    signIn: '/',
    error: '/',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async signIn({ user }) {
      const allowed = await isEmailAllowed(user.email);
      if (!allowed) {
        await appendLoginLog(user.email || '', user.name || '', 'Từ chối (Chưa cấp quyền)');
        return false;
      }
      const isAdmin = isAdminEmail(user.email);
      await appendLoginLog(user.email || '', user.name || '', isAdmin ? 'Admin' : 'User');
      return true;
    },
    async session({ session }) {
      if (session.user) {
        const allowed = await isEmailAllowed(session.user.email);
        (session.user as { isAdmin?: boolean; isRevoked?: boolean }).isAdmin =
          isAdminEmail(session.user.email);
        (session.user as { isRevoked?: boolean }).isRevoked = !allowed;
      }
      return session;
    },
  },
};