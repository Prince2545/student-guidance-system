import { readCollection, writeCollection, upsertById } from "./jsondb.js";

const FILE = "users.json";

export function getUserById(id) {
  return readCollection(FILE).find((u) => u.id === id) || null;
}

export function upsertUser(user) {
  const users = readCollection(FILE);
  upsertById(users, user);
  writeCollection(FILE, users);
  return user;
}
