import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { appendLoginLog } from './system-sheet';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async signIn({ user }) {
      const role = user.email === process.env.ADMIN_EMAIL ? 'Admin' : 'User';
      await appendLoginLog(user.email || '', user.name || '', role);
      return true;
    },
    async session({ session }) {
      if (session.user) {
        (session.user as { isAdmin?: boolean }).isAdmin =
          session.user.email === process.env.ADMIN_EMAIL;
      }
      return session;
    },
  },
};