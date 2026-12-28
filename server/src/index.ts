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

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" },
});

const port = Number(process.env.PORT) || 3001;
const instance = loadInstanceConfig();
const origins = (process.env.CORS_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

app.use(cors({ origin: origins, credentials: true }));
app.use(express.json());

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

app.use("/auth", authRouter);
app.use(meRouter);
app.use(usersRouter);
app.use(notesRouter);

io.on("connection", (socket) => {
  socket.emit("ready", { instance: instance.appId });
});

export { app, httpServer, io };

if (process.env.NODE_ENV !== "test") {
  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`${instance.appName} API listening on port ${port}`);
  });
}
