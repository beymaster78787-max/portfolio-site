import { NextResponse } from 'next/server';
import { createHelpdeskTicket } from '@/lib/db';
import {
  checkRateLimit,
  getClientIp,
  sanitizeText,
  validateEmail,
  validatePhone,
  verifySameOrigin,
} from '@/lib/security';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`helpdesk:${ip}`, 6, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many messages sent. Please wait a few minutes and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      orderNumber?: string;
      subject?: string;
      message?: string;
    };

    const name = sanitizeText(body.name, 120);
    const email = sanitizeText(body.email, 160);
    const phone = sanitizeText(body.phone, 24);
    const subject = sanitizeText(body.subject, 160);
    const message = sanitizeText(body.message, 1500);

    if (!name || !subject || !message) {
      return NextResponse.json(
        { error: 'Please enter your name, subject, and message.' },
        { status: 400 }
      );
    }
    if (email && !validateEmail(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (phone && !validatePhone(phone)) {
      return NextResponse.json({ error: 'Please enter a valid phone number.' }, { status: 400 });
    }
    if (!email && !phone) {
      return NextResponse.json(
        { error: 'Please provide an email address or phone number so we can reply.' },
        { status: 400 }
      );
    }

    const ticket = await createHelpdeskTicket({
      name,
      email,
      phone,
      orderNumber: body.orderNumber,
      subject,
      message,
    });

    return NextResponse.json({ ok: true, ticketNumber: ticket.ticketNumber });
  } catch {
    return NextResponse.json({ error: 'Unable to submit your message.' }, { status: 400 });
  }
}
