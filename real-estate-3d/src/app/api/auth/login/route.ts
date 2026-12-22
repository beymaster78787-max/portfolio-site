import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/lib/validation";
import { findAdminByEmail } from "@/lib/data-service";
import {
  verifyPassword,
  signSessionToken,
  SESSION_COOKIE_NAME,
  checkRateLimit,
  getClientIp,
  verifyTurnstileToken,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials format." },
        { status: 400 }
      );
    }

    const turnstileOk = await verifyTurnstileToken(parsed.data.turnstileToken);
    if (!turnstileOk) {
      return NextResponse.json(
        { error: "Bot verification failed. Please retry." },
        { status: 400 }
      );
    }

    const admin = await findAdminByEmail(parsed.data.email);
    if (!admin || !verifyPassword(parsed.data.password, admin.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = signSessionToken({
      userId: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    });

    const res = NextResponse.json({
      user: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch {
    return NextResponse.json({ error: "Unable to process login." }, { status: 500 });
  }
}
