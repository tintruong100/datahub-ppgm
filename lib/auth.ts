import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { appendLoginLog, isEmailAllowed } from './system-sheet';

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
        return false; // Chặn không cho vào
      }
      const isAdmin = user.email?.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase();
      await appendLoginLog(user.email || '', user.name || '', isAdmin ? 'Admin' : 'User');
      return true;
    },
    async session({ session }) {
      if (session.user) {
        const allowed = await isEmailAllowed(session.user.email);
        (session.user as { isAdmin?: boolean; isRevoked?: boolean }).isAdmin =
          session.user.email?.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase();
        (session.user as { isRevoked?: boolean }).isRevoked = !allowed;
      }
      return session;
    },
  },
};