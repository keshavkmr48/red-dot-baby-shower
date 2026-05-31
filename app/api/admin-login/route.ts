import { NextResponse } from "next/server";
import {
  checkPasscode,
  createAdminSessionResponse,
  isAdminConfigured,
} from "@/lib/admin-auth";

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Set MEMORIES_ADMIN_PASSCODE in .env.local first." },
      { status: 500 }
    );
  }

  const body = await request.json();
  const passcode = String(body.passcode || "");

  if (!checkPasscode(passcode)) {
    return NextResponse.json({ error: "Incorrect passcode." }, { status: 401 });
  }

  return createAdminSessionResponse();
}
