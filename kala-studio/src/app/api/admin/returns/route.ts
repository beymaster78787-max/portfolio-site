import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/auth';
import { createReturnRequest, updateReturnRequest } from '@/lib/db';
import { verifySameOrigin } from '@/lib/security';
import { ReturnExchangeRequest } from '@/lib/types';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Omit<
      ReturnExchangeRequest,
      'id' | 'createdAt' | 'restocked' | 'status'
    >;
    if (!body.orderNumber || !body.itemTitle || !body.reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    const created = await createReturnRequest(body);
    revalidatePath('/admin');
    return NextResponse.json({ ok: true, request: created });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to submit request' },
      { status: 400 }
    );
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
      requestId: string;
      status?: ReturnExchangeRequest['status'];
      resolutionNote?: string;
      restockNow?: boolean;
    };
    const updated = await updateReturnRequest(body.requestId, body);
    if (!updated) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, request: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update request' },
      { status: 400 }
    );
  }
}
