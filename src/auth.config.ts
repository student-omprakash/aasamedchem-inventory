import type { NextAuthConfig } from "next-auth";

// This is exported separately so middleware can import it without
// pulling in the Node.js database drivers (neon uses edge-incompatible APIs).
// The full auth config in auth.ts adds the credentials provider which uses bcrypt.
export const authConfig: NextAuthConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isPublicPage = ["/login", "/register"].includes(nextUrl.pathname);

      if (isPublicPage) return true;
      if (isLoggedIn) return true;
      return false;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        (session.user as any).role = token.role as string;
      }
      return session;
    },
  },
  providers: [],
};
