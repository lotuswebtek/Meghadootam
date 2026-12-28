import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export type InstanceConfig = {
  appId: string;
  appName: string;
  tagline: string;
  quota: { men: number; women: number; minTotal: number };
  noteLifetimeHours: number;
  interestTags: string[];
  launchCities: string[];
};

function resolveConfigPath(): string {
  const candidates = [
    path.resolve(process.cwd(), "config/instances/meghadootam.json"),
    path.resolve(process.cwd(), "../config/instances/meghadootam.json"),
    path.resolve(__dirname, "../../config/instances/meghadootam.json"),
    path.resolve(__dirname, "../../../config/instances/meghadootam.json"),
  ];

  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error("Instance config not found: config/instances/meghadootam.json");
  }
  return found;
}

export function loadInstanceConfig(): InstanceConfig {
  const raw = fs.readFileSync(resolveConfigPath(), "utf8");
  return JSON.parse(raw) as InstanceConfig;
}
