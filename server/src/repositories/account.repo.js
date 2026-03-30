import { readCollection, writeCollection, upsertById } from "./jsondb.js";

const FILE = "accounts.json";

export function getAccountByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  return readCollection(FILE).find((a) => a.email.toLowerCase() === normalized) || null;
}

export function getAccountById(id) {
  return readCollection(FILE).find((a) => a.id === id) || null;
}

export function upsertAccount(account) {
  const all = readCollection(FILE);
  upsertById(all, account);
  writeCollection(FILE, all);
  return account;
}
