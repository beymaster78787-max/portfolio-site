import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/auth';
import { updateOrder, UpdateOrderPatch } from '@/lib/db';
import { isSafeHttpOrRelativeUrl, verifySameOrigin } from '@/lib/security';

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { orderId: string } & UpdateOrderPatch;
    if (!body.orderId) {
      return NextResponse.json({ error: 'Missing orderId' }, { status: 400 });
    }
    if (body.trackingUrl && !isSafeHttpOrRelativeUrl(body.trackingUrl)) {
      return NextResponse.json(
        { error: 'Tracking URL must begin with https:// or http://.' },
        { status: 400 }
      );
    }
    const updated = await updateOrder(body.orderId, body);
    if (!updated) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update order' },
      { status: 400 }
    );
  }
}
