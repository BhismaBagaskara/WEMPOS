import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { SessionUser } from "./types";

const COOKIE_NAME = "wempos_session";

function getSecret(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET || "wempos-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export function getSupervisorIds(): string[] {
  const env = process.env.SUPERVISOR_IDS || "148103";
  return env
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.employeeId || !payload.role) return null;
    return {
      employeeId: String(payload.employeeId),
      name: String(payload.name ?? payload.employeeId),
      role: payload.role === "SUPERVISOR" ? "SUPERVISOR" : "SALESMAN",
      salesforce: payload.salesforce ? String(payload.salesforce) : undefined,
      tipe:
        payload.tipe === "TG" || payload.tipe === "TR" ? payload.tipe : undefined,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const token = await createSessionToken(user);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL) || process.env.FORCE_SECURE_COOKIE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireSession(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireSupervisor(): Promise<SessionUser> {
  const user = await requireSession();
  if (user.role !== "SUPERVISOR") throw new Error("FORBIDDEN");
  return user;
}
