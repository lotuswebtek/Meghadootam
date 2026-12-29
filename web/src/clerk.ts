import { Clerk } from "@clerk/clerk-js";
import { ui } from "@clerk/ui";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;

export const clerk = publishableKey ? new Clerk(publishableKey) : null;
let loaded = false;

export function clerkConfigured() {
  return Boolean(clerk);
}

export function clerkIsReady() {
  return loaded;
}

export async function loadClerk() {
  if (!clerk || loaded) return clerk;
  await clerk.load({ ui });
  loaded = true;
  return clerk;
}

export async function clerkToken() {
  const client = await loadClerk();
  return client?.session?.getToken() ?? null;
}
