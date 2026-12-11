import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const dataDir = process.env.DATA_DIR || path.join(root, "data");
const logFile = path.join(dataDir, "activity.jsonl");
const MAX_READ = 200;

export interface ActivityEvent {
  id: string;
  at: string;
  action: string;
  targetId?: string;
  targetName?: string;
  detail?: string;
  ip?: string;
  ua?: string;
}

function ensureDir(): void {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

export function appendActivity(event: ActivityEvent): void {
  ensureDir();
  const line = JSON.stringify(event) + "\n";
  fs.appendFileSync(logFile, line, "utf8");
}

export function readActivity(limit = 50): ActivityEvent[] {
  ensureDir();
  if (!fs.existsSync(logFile)) return [];
  const raw = fs.readFileSync(logFile, "utf8");
  const lines = raw.split("\n").filter(Boolean);
  const out: ActivityEvent[] = [];
  for (let i = lines.length - 1; i >= 0 && out.length < Math.min(limit, MAX_READ); i--) {
    try {
      const row = JSON.parse(lines[i]) as ActivityEvent;
      if (row && typeof row.at === "string" && typeof row.action === "string") {
        out.push(row);
      }
    } catch {
      // skip bad line
    }
  }
  return out;
}

export function isValidActivity(body: unknown): body is ActivityEvent {
  if (!body || typeof body !== "object") return false;
  const o = body as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.at === "string" &&
    typeof o.action === "string" &&
    ["add", "remove", "reset"].includes(o.action)
  );
}
