// Edge-safe (used by middleware). No Node or Prisma imports here.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "zf_session";
export type SessionPayload = { uid: string; tid: string; role: string };

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(secret ?? "dev-insecure-secret-change-me-0123456789");
}

export async function signSession(p: SessionPayload) {
  return new SignJWT(p).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(key());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, key());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
