import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "rsvp_admin";

function credentials() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  return username && password ? { username, password } : null;
}

function same(a: string, b: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

// Derived from the credentials, so changing the password signs everyone out.
function sessionToken(username: string, password: string) {
  return createHmac("sha256", password).update(`admin:${username}`).digest("hex");
}

export async function isAdmin() {
  const creds = credentials();
  if (!creds) return false;
  const cookie = (await cookies()).get(COOKIE)?.value;
  return !!cookie && same(cookie, sessionToken(creds.username, creds.password));
}

export async function signIn(username: string, password: string) {
  const creds = credentials();
  if (!creds) return false;
  const userOk = same(username, creds.username);
  const passOk = same(password, creds.password);
  if (!userOk || !passOk) return false;
  (await cookies()).set(COOKIE, sessionToken(creds.username, creds.password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return true;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}
