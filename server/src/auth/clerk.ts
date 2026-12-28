import { createClerkClient, verifyToken } from "@clerk/backend";

function secretKey(): string {
  const key = process.env.CLERK_SECRET_KEY;
  if (!key) {
    throw new Error("CLERK_SECRET_KEY is required");
  }
  return key;
}

export async function verifyClerkSession(token: string) {
  const payload = await verifyToken(token, { secretKey: secretKey() });
  const client = createClerkClient({ secretKey: secretKey() });
  const user = await client.users.getUser(payload.sub);
  const email = user.emailAddresses.find((item) => item.id === user.primaryEmailAddressId)?.emailAddress
    ?? user.emailAddresses[0]?.emailAddress
    ?? null;

  return {
    clerkUserId: user.id,
    email,
    legalName: [user.firstName, user.lastName].filter(Boolean).join(" ") || null,
  };
}
