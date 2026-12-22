import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { updateCustomerNotes } from '@/lib/db';
import { verifySameOrigin } from '@/lib/security';

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await request.json()) as { customerId: string; notes: string };
  const updated = await updateCustomerNotes(body.customerId, body.notes);
  if (!updated) {
    return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, customer: updated });
}
