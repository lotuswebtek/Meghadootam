/**
 * Railway cron worker. Prompt 5 will dissolve expired Cloud Notes here.
 * This first version only proves the worker can boot and read instance config.
 */
import fs from "node:fs";
import path from "node:path";

function loadInstanceName(): string {
  const candidates = [
    path.resolve(process.cwd(), "config/instances/meghadootam.json"),
    path.resolve(process.cwd(), "../config/instances/meghadootam.json"),
  ];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    return "meghadootam";
  }
  const config = JSON.parse(fs.readFileSync(found, "utf8")) as { appName: string };
  return config.appName;
}

const startedAt = new Date().toISOString();
console.log(
  JSON.stringify({
    job: "heartbeat",
    instance: loadInstanceName(),
    startedAt,
    message: "Jobs worker is ready. Cloud Note dissolution is scheduled for Prompt 5.",
  }),
);
