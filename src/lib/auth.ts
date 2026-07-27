import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { query, sql } from "./db";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [Google],
  callbacks: {
    async signIn({ user }) {
      if (!user.email || !user.name) return false;
      const existing = await query(
        sql`SELECT id FROM users WHERE email = ${user.email}`
      );
      if (existing.length === 0) {
        await query(
          sql`INSERT INTO users (id, name, email, image) VALUES (${user.id}, ${user.name}, ${user.email}, ${user.image})`
        );
      }
      return true;
    },
    async session({ session }) {
      if (session.user?.email) {
        const rows = await query<{ id: string; name: string; email: string; image: string; bio: string }>(
          sql`SELECT id, name, email, image, bio FROM users WHERE email = ${session.user.email}`
        );
        if (rows.length > 0) {
          session.user.id = rows[0].id;
          (session.user as { bio?: string }).bio = rows[0].bio;
        }
      }
      return session;
    },
  },
  pages: {
    signIn: "/",
  },
});
