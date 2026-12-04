import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  // Falls back to the current origin when unset, so production deployments do
  // not accidentally call localhost.
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL || undefined,
});

export const { signIn, signUp, signOut, useSession } = authClient;