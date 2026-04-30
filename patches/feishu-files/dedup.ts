import fs from "fs/promises";
import path from "path";
import { homedir } from "os";

const REPLIED_FILE = path.join(homedir(), ".openclaw", "workspace", "memory", "feishu_replied.json");
const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

let repliedCache: Map<string, number> | null = null;

export async function loadRepliedMessages(): Promise<Map<string, number>> {
  if (repliedCache) return repliedCache;
  try {
    const data = await fs.readFile(REPLIED_FILE, "utf-8");
    const obj = JSON.parse(data) as Record<string, number>;
    const now = Date.now();
    repliedCache = new Map();
    for (const [id, ts] of Object.entries(obj)) {
      if (now - ts < RETENTION_MS) repliedCache.set(id, ts);
    }
    return repliedCache;
  } catch {
    repliedCache = new Map();
    return repliedCache;
  }
}

export async function hasReplied(messageId: string): Promise<boolean> {
  const replied = await loadRepliedMessages();
  return replied.has(messageId);
}

export async function recordReplied(messageId: string): Promise<void> {
  if (!repliedCache) repliedCache = new Map();
  repliedCache.set(messageId, Date.now());
  const obj: Record<string, number> = {};
  for (const [id, ts] of repliedCache.entries()) obj[id] = ts;
  try {
    await fs.mkdir(path.dirname(REPLIED_FILE), { recursive: true });
    await fs.writeFile(REPLIED_FILE, JSON.stringify(obj, null, 2));
  } catch (err) {
    console.error(`[feishu-dedup] Save failed: ${err}`);
  }
}
