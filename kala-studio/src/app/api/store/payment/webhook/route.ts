import { NextResponse } from 'next/server';
import { mutateDb } from '@/lib/db';
import {
  getRazorpayConfig,
  verifyRazorpayWebhookSignature,
} from '@/lib/razorpay';

export async function POST(request: Request) {
  const signature = request.headers.get('x-razorpay-signature') || '';
  const rawBody = await request.text();
  const rzp = getRazorpayConfig();

  if (!rzp.hasWebhookSecret) {
    return NextResponse.json(
      { error: 'Webhook secret not configured.' },
      { status: 503 }
    );
  }

  const valid = verifyRazorpayWebhookSignature(
    rawBody,
    signature,
    rzp.webhookSecret
  );
  if (!valid) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            status?: string;
          };
        };
      };
    };

    const paymentId = event.payload?.payment?.entity?.id;
    const eventType = event.event || '';

    if (paymentId) {
      await mutateDb((db) => {
        const order = db.orders.find((o) => o.paymentReferenceId === paymentId);
        if (!order) return;

        const now = new Date().toISOString();
        if (eventType === 'payment.captured' && order.paymentStatus !== 'Paid') {
          order.paymentStatus = 'Paid';
          order.timeline.push({
            status: order.fulfillmentStatus,
            timestamp: now,
            note: `Razorpay webhook confirmed capture (${paymentId})`,
          });
        } else if (eventType === 'payment.failed') {
          order.paymentStatus = 'Failed';
          order.timeline.push({
            status: order.fulfillmentStatus,
            timestamp: now,
            note: `Razorpay webhook reported failure (${paymentId})`,
          });
        } else if (eventType.startsWith('refund.')) {
          order.paymentStatus = 'Refunded';
          order.timeline.push({
            status: order.fulfillmentStatus,
            timestamp: now,
            note: `Razorpay refund processed (${paymentId})`,
          });
        }
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload.' }, { status: 400 });
  }
}
