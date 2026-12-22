import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pin = (searchParams.get('pin') || '').trim();

  if (!/^\d{6}$/.test(pin)) {
    return NextResponse.json(
      { serviceable: false, error: 'Enter a valid 6-digit Indian pincode.' },
      { status: 400 }
    );
  }

  const db = await getDb();
  const rules = db.settings.shippingAndPayments;

  if (rules.unserviceablePincodes.includes(pin) || pin.startsWith('0')) {
    return NextResponse.json({
      serviceable: false,
      pincode: pin,
      message: 'Courier delivery is currently unavailable for this pincode. Message us on WhatsApp for Speed Post dispatch.',
    });
  }

  const isMetro = rules.expressMetroPrefixes.some((prefix) => pin.startsWith(prefix));
  const minDays = isMetro ? 2 : 4;
  const maxDays = isMetro ? 4 : 6;

  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() + minDays);
  const end = new Date(now);
  end.setDate(now.getDate() + maxDays);

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

  return NextResponse.json({
    serviceable: true,
    pincode: pin,
    isExpress: isMetro,
    windowLabel: `${fmt(start)} – ${fmt(end)}`,
    courierNote: isMetro ? 'Express Air (BlueDart / Delhivery)' : 'Standard Air Surface',
    codAvailable: rules.codEnabled,
    codFee: rules.codFee,
    codMaxAmount: rules.codMaxAmount,
  });
}
