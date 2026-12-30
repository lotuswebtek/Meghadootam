import "dotenv/config";
import cors from "cors";
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { loadInstanceConfig } from "./config.js";
import { prisma } from "./db.js";
import { authRouter } from "./routes/auth.js";
import { meRouter, usersRouter } from "./routes/me.js";
import { notesRouter } from "./routes/notes.js";
import { loungesRouter } from "./routes/lounges.js";
import { connectionsRouter } from "./routes/connections.js";
import { safetyRouter } from "./routes/safety.js";
import { personaWebhook, verificationRouter } from "./routes/verification.js";
import { eventsRouter } from "./routes/events.js";
import { notificationsRouter } from "./routes/notifications.js";
import { contactRouter } from "./routes/contact.js";
import { attachSockets } from "./socket.js";
import { setIo } from "./realtime.js";
import { dissolveExpiredNotes, remindUpcomingMeetups } from "./jobs/dissolveNotes.js";
import { authLimiter, contactLimiter, globalLimiter, writeLimiter } from "./security/rateLimit.js";
import { captureServerError, initSentry } from "./sentry.js";

initSentry();

const app = express();
const httpServer = createServer(app);
const instance = loadInstanceConfig();
const origins = (process.env.CORS_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

app.set("trust proxy", 1);

const io = new Server(httpServer, {
  cors: { origin: origins, credentials: true },
});
setIo(io);

const port = Number(process.env.PORT) || 3001;

app.use(cors({ origin: origins, credentials: true }));
app.use(globalLimiter);
app.post("/webhooks/persona", express.raw({ type: "*/*" }), (req, res) => {
  void personaWebhook(req, res);
});
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
  if (req.method !== "POST" || req.path.startsWith("/webhooks") || req.path.startsWith("/auth") || req.path === "/contact") {
    next();
    return;
  }
  writeLimiter(req, res, next);
});

app.get("/health", async (_req, res) => {
  let database: "up" | "down" = "down";

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = "up";
  } catch {
    database = "down";
  }

  const ok = database === "up";
  res.status(ok ? 200 : 503).json({
    status: ok ? "ok" : "degraded",
    service: "smart-meetup-api",
    instance: instance.appId,
    appName: instance.appName,
    database,
    timestamp: new Date().toISOString(),
  });
});

app.use("/auth", authLimiter, authRouter);
app.use(meRouter);
app.use(usersRouter);
app.use(notesRouter);
app.use(loungesRouter);
app.use(connectionsRouter);
app.use(safetyRouter);
app.use(verificationRouter);
app.use(eventsRouter);
app.use(notificationsRouter);
app.use("/contact", contactLimiter);
app.use(contactRouter);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  captureServerError(error);
  console.error(error);
  if (!res.headersSent) {
    res.status(500).json({ error: "Something went wrong." });
  }
});

attachSockets(io);

export { app, httpServer, io };

async function runHousekeeping() {
  try {
    await dissolveExpiredNotes();
    await remindUpcomingMeetups();
  } catch (error) {
    console.warn("[jobs] housekeeping skipped", error instanceof Error ? error.message : error);
  }
}

if (process.env.NODE_ENV !== "test") {
  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`${instance.appName} API listening on port ${port}`);
  });
  void runHousekeeping();
  setInterval(() => {
    void runHousekeeping();
  }, 15 * 60 * 1000);
}
