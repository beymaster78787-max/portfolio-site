import { NextRequest, NextResponse } from "next/server";
import { listInquiries, createInquiry } from "@/lib/data-service";
import {
  requireAdminSession,
  checkRateLimit,
  getClientIp,
  sanitizeText,
  verifyTurnstileToken,
} from "@/lib/security";
import { inquirySchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const items = await listInquiries();
  return NextResponse.json({ inquiries: items });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`inquiry:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many inquiry requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = inquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check your details." },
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

    const d = parsed.data;
    const created = await createInquiry({
      name: sanitizeText(d.name),
      phone: sanitizeText(d.phone),
      email: d.email.trim().toLowerCase(),
      interestType: sanitizeText(d.interestType),
      propertyId: d.propertyId || null,
      propertyTitle: d.propertyTitle ? sanitizeText(d.propertyTitle) : null,
      selectedRef: d.selectedRef ? sanitizeText(d.selectedRef) : null,
      message: sanitizeText(d.message),
    });

    return NextResponse.json({ inquiry: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit inquiry." }, { status: 500 });
  }
}
