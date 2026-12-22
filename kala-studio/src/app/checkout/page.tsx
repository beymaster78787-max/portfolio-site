import React from 'react';
import { getDb } from '@/lib/db';
import { getRazorpayConfig } from '@/lib/razorpay';
import { CheckoutClient } from '@/components/store/CheckoutClient';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const db = await getDb();
  const rzp = getRazorpayConfig(db.settings.shippingAndPayments.razorpayKeyIdPlaceholder);
  return (
    <CheckoutClient
      settings={db.settings}
      razorpayConfigured={rzp.isConfigured}
    />
  );
}
