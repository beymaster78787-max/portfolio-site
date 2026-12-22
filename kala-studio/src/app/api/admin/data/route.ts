import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getRazorpayConfig } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const db = await getDb();
  const rzp = getRazorpayConfig(db.settings.shippingAndPayments.razorpayKeyIdPlaceholder);
  return NextResponse.json({
    ...db,
    gatewayStatus: {
      razorpayConfigured: rzp.isConfigured,
      webhookConfigured: rzp.hasWebhookSecret,
      keyIdMode: rzp.keyId.startsWith('rzp_live_')
        ? 'LIVE'
        : rzp.keyId.startsWith('rzp_test_')
        ? 'TEST'
        : 'UNSET',
    },
  });
}
