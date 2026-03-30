import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { makeId } from "../util/ids.js";
import { config } from "../config.js";
import { getAccountByEmail, upsertAccount, getAccountById } from "../repositories/account.repo.js";

function signToken(account) {
  return jwt.sign({ sub: account.id, email: account.email, name: account.name }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn
  });
}

function sanitize(account) {
  if (!account) return null;
  return {
    id: account.id,
    email: account.email,
    name: account.name,
    phone: account.phone || null,
    birthdate: account.birthdate || null,
    createdAt: account.createdAt
  };
}

export async function signup(req, res, next) {
  try {
    const { email, password, name, phone, birthdate, securityQuestion, securityAnswer } = req.body || {};
    if (!email || !password || !name || !securityQuestion || !securityAnswer) {
      const e = new Error("name, email, password, securityQuestion, securityAnswer required");
      e.status = 400;
      throw e;
    }
    if (String(securityQuestion).trim().length < 3 || String(securityAnswer).trim().length < 1) {
      const e = new Error("securityQuestion and securityAnswer must be valid");
      e.status = 400;
      throw e;
    }
    if (getAccountByEmail(email)) {
      const e = new Error("Email already registered");
      e.status = 409;
      throw e;
    }
    const now = new Date().toISOString();
    const account = {
      id: makeId("acct"),
      email: String(email).trim().toLowerCase(),
      passwordHash: await bcrypt.hash(password, 10),
      name,
      phone: phone ? String(phone) : null,
      birthdate: birthdate ? String(birthdate) : null,
      securityQuestion: String(securityQuestion),
      securityAnswerHash: await bcrypt.hash(String(securityAnswer), 10),
      createdAt: now,
      updatedAt: now
    };
    upsertAccount(account);
    const token = signToken(account);
    res.json({ data: { token, user: sanitize(account) }, meta: { ts: now, version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const account = getAccountByEmail(email);
    if (!account || !(await bcrypt.compare(password || "", account.passwordHash))) {
      const e = new Error("Invalid credentials");
      e.status = 401;
      throw e;
    }
    const token = signToken(account);
    res.json({ data: { token, user: sanitize(account) }, meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export function me(req, res) {
  const account = getAccountById(req.auth.sub);
  res.json({ data: sanitize(account), meta: { ts: new Date().toISOString(), version: "v1" } });
}

export async function updateProfile(req, res, next) {
  try {
    const account = getAccountById(req.auth.sub);
    if (!account) {
      const e = new Error("Account not found");
      e.status = 404;
      throw e;
    }

    const { name, email, phone, birthdate } = req.body || {};
    const next = { ...account };

    if (name !== undefined) next.name = String(name);
    if (email !== undefined) next.email = String(email).toLowerCase();
    if (phone !== undefined) next.phone = phone ? String(phone) : null;
    if (birthdate !== undefined) next.birthdate = birthdate ? String(birthdate) : null;

    if (email && String(email).toLowerCase() !== account.email.toLowerCase()) {
      const existing = getAccountByEmail(email);
      if (existing && existing.id !== account.id) {
        const e = new Error("Email already registered");
        e.status = 409;
        throw e;
      }
    }

    next.updatedAt = new Date().toISOString();
    upsertAccount(next);
    res.json({ data: sanitize(next), meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const account = getAccountById(req.auth.sub);
    if (!account) {
      const e = new Error("Account not found");
      e.status = 404;
      throw e;
    }

    const { oldPassword, newPassword } = req.body || {};
    if (!oldPassword || !newPassword) throw Object.assign(new Error("oldPassword and newPassword required"), { status: 400 });
    const ok = await bcrypt.compare(String(oldPassword), account.passwordHash);
    if (!ok) throw Object.assign(new Error("Invalid password"), { status: 401 });

    account.passwordHash = await bcrypt.hash(String(newPassword), 10);
    account.updatedAt = new Date().toISOString();
    upsertAccount(account);
    res.json({ data: sanitize(account), meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export async function changeSecurityQuestion(req, res, next) {
  try {
    const account = getAccountById(req.auth.sub);
    if (!account) {
      const e = new Error("Account not found");
      e.status = 404;
      throw e;
    }

    const { oldPassword, securityQuestion, securityAnswer } = req.body || {};
    if (!oldPassword || !securityQuestion || !securityAnswer) {
      throw Object.assign(new Error("oldPassword, securityQuestion, securityAnswer required"), { status: 400 });
    }
    const ok = await bcrypt.compare(String(oldPassword), account.passwordHash);
    if (!ok) throw Object.assign(new Error("Invalid password"), { status: 401 });

    account.securityQuestion = String(securityQuestion);
    account.securityAnswerHash = await bcrypt.hash(String(securityAnswer), 10);
    account.updatedAt = new Date().toISOString();
    upsertAccount(account);
    res.json({ data: sanitize(account), meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export async function requestResetQuestion(req, res, next) {
  try {
    const { email } = req.body || {};
    if (!email) throw Object.assign(new Error("email required"), { status: 400 });

    const account = getAccountByEmail(email);
    // Avoid leaking whether the email exists.
    const securityQuestion = account?.securityQuestion || "Security question";
    res.json({ data: { securityQuestion }, meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export async function confirmResetPassword(req, res, next) {
  try {
    const { email, answer, newPassword } = req.body || {};
    if (!email || !answer || !newPassword) throw Object.assign(new Error("email, answer, newPassword required"), { status: 400 });

    const account = getAccountByEmail(email);
    if (!account) throw Object.assign(new Error("Invalid reset details"), { status: 400 });

    if (!account.securityAnswerHash) throw Object.assign(new Error("Invalid reset details"), { status: 400 });
    const ok = await bcrypt.compare(String(answer), account.securityAnswerHash);
    if (!ok) throw Object.assign(new Error("Invalid reset details"), { status: 400 });

    account.passwordHash = await bcrypt.hash(String(newPassword), 10);
    account.updatedAt = new Date().toISOString();
    upsertAccount(account);

    res.json({ data: { ok: true }, meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}
