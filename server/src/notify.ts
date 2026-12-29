import { prisma } from "./db.js";

export type NotifyKind =
  | "note_join"
  | "lounge_ready"
  | "lounge_message"
  | "connection_request"
  | "meetup_reminder"
  | "note_dissolved";

const PREF: Record<NotifyKind, "notifyJoins" | "notifyLounge" | "notifyConnections" | "notifyReminders"> = {
  note_join: "notifyJoins",
  lounge_ready: "notifyLounge",
  lounge_message: "notifyLounge",
  connection_request: "notifyConnections",
  meetup_reminder: "notifyReminders",
  note_dissolved: "notifyReminders",
};

export async function notifyUser(userId: string, kind: NotifyKind, body: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.suspendedAt) return;
  if (!user[PREF[kind]]) return;

  await prisma.appNotification.create({
    data: { userId, kind, body },
  });

  const tokens = await prisma.deviceToken.findMany({ where: { userId } });
  if (!tokens.length) return;

  try {
    const { getFirebaseMessaging } = await import("./push/firebaseMessaging.js");
    const messaging = await getFirebaseMessaging();
    if (!messaging) return;
    await messaging.sendEachForMulticast({
      tokens: tokens.map((item) => item.token),
      notification: { title: "Meghadootam", body },
      data: { kind },
    });
  } catch (error) {
    console.warn("[notify] push skipped", error instanceof Error ? error.message : error);
  }
}

export async function notifyMany(userIds: string[], kind: NotifyKind, body: string) {
  await Promise.all(userIds.map((userId) => notifyUser(userId, kind, body)));
}
