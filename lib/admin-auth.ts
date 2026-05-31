import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const ADMIN_COOKIE = "memories_admin";

function getPasscode() {
  return process.env.MEMORIES_ADMIN_PASSCODE || "";
}

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  const passcode = getPasscode();

  return Boolean(passcode && token === passcode);
}

export function isAdminConfigured() {
  return Boolean(getPasscode());
}

export function createAdminSessionResponse() {
  const response = NextResponse.json({ data: { ok: true } });
  response.cookies.set(ADMIN_COOKIE, getPasscode(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return response;
}

export function clearAdminSessionResponse() {
  const response = NextResponse.json({ data: { ok: true } });
  response.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function requireAdmin() {
  if (await isAdminAuthenticated()) return null;
  return NextResponse.json({ error: "Admin passcode required." }, { status: 401 });
}

export function checkPasscode(value: string) {
  const passcode = getPasscode();
  return Boolean(passcode && value === passcode);
}
