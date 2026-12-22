import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  createHelpdeskTicket,
  deleteHelpdeskTicket,
  updateHelpdeskTicket,
} from '@/lib/db';
import { sanitizeText, verifySameOrigin } from '@/lib/security';
import { HelpdeskTicketStatus } from '@/lib/types';

const VALID_STATUSES: HelpdeskTicketStatus[] = [
  'Open',
  'In Progress',
  'Resolved',
  'Closed',
];

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
    const subject = sanitizeText(body.subject, 160);
    const message = sanitizeText(body.message, 1500);
    if (!name || !subject || !message) {
      return NextResponse.json(
        { error: 'Name, subject, and message are required.' },
        { status: 400 }
      );
    }
    const ticket = await createHelpdeskTicket({
      name,
      email: body.email || '',
      phone: body.phone || '',
      orderNumber: body.orderNumber,
      subject,
      message,
    });
    return NextResponse.json({ ok: true, ticket });
  } catch {
    return NextResponse.json({ error: 'Unable to create ticket.' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      ticketId?: string;
      status?: HelpdeskTicketStatus;
      adminNote?: string;
      replyText?: string;
    };
    if (!body.ticketId) {
      return NextResponse.json({ error: 'Missing ticketId' }, { status: 400 });
    }
    const status =
      body.status && VALID_STATUSES.includes(body.status) ? body.status : undefined;
    const updated = await updateHelpdeskTicket(body.ticketId, {
      status,
      adminNote: body.adminNote,
      replyText: body.replyText,
    });
    if (!updated) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, ticket: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update ticket.' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  await deleteHelpdeskTicket(id);
  return NextResponse.json({ ok: true });
}
