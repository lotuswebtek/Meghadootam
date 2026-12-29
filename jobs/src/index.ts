/**
 * Railway cron worker. Schedule: every 15 minutes.
 * Finds OPEN Cloud Notes past expiresAt, marks them DISSOLVED, removes join rows,
 * and privately notifies participants. Safe to run twice: only OPEN notes change.
 */
import "dotenv/config";
import pg from "pg";

const DISSOLVE_MESSAGE = "This cloud drifted away — try dropping another";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required");
  }

  const client = new pg.Client({ connectionString });
  await client.connect();

  try {
    const expired = await client.query<{ id: string }>(
      `SELECT id FROM "CloudNote" WHERE status = 'OPEN' AND "expiresAt" <= NOW()`,
    );

    let dissolved = 0;
    for (const note of expired.rows) {
      const joins = await client.query<{ userId: string }>(
        `SELECT "userId" FROM "NoteJoin" WHERE "noteId" = $1`,
        [note.id],
      );
      const updated = await client.query(
        `UPDATE "CloudNote" SET status = 'DISSOLVED' WHERE id = $1 AND status = 'OPEN'`,
        [note.id],
      );
      if (updated.rowCount === 0) continue;

      await client.query(`DELETE FROM "NoteJoin" WHERE "noteId" = $1`, [note.id]);
      for (const join of joins.rows) {
        await client.query(
          `INSERT INTO "AppNotification" (id, "userId", kind, body, "createdAt")
           VALUES ($1, $2, 'note_dissolved', $3, NOW())`,
          [crypto.randomUUID(), join.userId, DISSOLVE_MESSAGE],
        );
      }
      dissolved += 1;
    }

    console.log(
      JSON.stringify({
        job: "dissolve-notes",
        scanned: expired.rowCount ?? 0,
        dissolved,
        at: new Date().toISOString(),
      }),
    );
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
