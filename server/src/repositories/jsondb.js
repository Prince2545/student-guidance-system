import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve(process.cwd(), "..", "data");

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function readCollection(fileName) {
  ensureDataDir();
  const p = path.join(DATA_DIR, fileName);
  if (!fs.existsSync(p)) return [];
  const raw = fs.readFileSync(p, "utf-8");
  if (!raw.trim()) return [];
  return JSON.parse(raw);
}

export function writeCollection(fileName, items) {
  ensureDataDir();
  const p = path.join(DATA_DIR, fileName);
  fs.writeFileSync(p, JSON.stringify(items, null, 2), "utf-8");
}

export function upsertById(items, item) {
  const idx = items.findIndex((x) => x.id === item.id);
  if (idx >= 0) items[idx] = item;
  else items.push(item);
  return items;
}
