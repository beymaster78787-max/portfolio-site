import React from 'react';
import Link from 'next/link';
import { StoreSettings } from '@/lib/types';
import { buildWhatsAppUrl } from '@/lib/format';

export function StoreFooter({ settings }: { settings: StoreSettings }) {
  const hasWhatsApp = Boolean(settings.whatsappNumber.trim());
  const waUrl = hasWhatsApp
    ? buildWhatsAppUrl(
        settings.whatsappNumber,
        `Hello ${settings.storeName}, I have a question regarding sizing and availability.`
      )
    : '';
  const footer = settings.footer;

  return (
    <footer className="border-t border-[#E5E0D8] bg-[#F2EEE8] text-[#1F1D1B]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              href="/"
              className="font-editorial text-2xl tracking-[0.22em] uppercase text-[#1F1D1B]"
            >
              {settings.wordmark || settings.storeName}
            </Link>
            {settings.tagline && (
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-[#6A635B]">
                {settings.tagline}
              </p>
            )}
            {footer?.heading && (
              <p className="mt-5 font-editorial text-xl text-[#1F1D1B]">{footer.heading}</p>
            )}
            {footer?.text && (
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#6A635B]">{footer.text}</p>
            )}
            {settings.studioAddress && (
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#6A635B]">
                {settings.studioAddress}
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-5 text-xs">
              {hasWhatsApp && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#8C4A32] underline underline-offset-4 hover:text-[#1F1D1B]"
                >
                  WhatsApp {settings.whatsappDisplay ? `(${settings.whatsappDisplay})` : ''}
                </a>
              )}
              {settings.supportEmail && (
                <a
                  href={`mailto:${settings.supportEmail}`}
                  className="text-[#6A635B] underline underline-offset-4 hover:text-[#1F1D1B]"
                >
                  {settings.supportEmail}
                </a>
              )}
            </div>
          </div>

          <div className="md:col-span-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#6A635B]">
              Shop
            </p>
            <ul className="mt-4 space-y-2.5 text-xs text-[#1F1D1B]">
              <li>
                <Link href="/shop?filter=new" className="hover:text-[#8C4A32]">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#8C4A32]">
                  All Dresses
                </Link>
              </li>
              {settings.silhouettes
                .filter((s) => s.visible)
                .slice(0, 4)
                .map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/shop?silhouette=${encodeURIComponent(s.name)}`}
                      className="hover:text-[#8C4A32]"
                    >
                      {s.label || s.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#6A635B]">
              Information
            </p>
            <ul className="mt-4 space-y-2.5 text-xs text-[#1F1D1B]">
              <li>
                <Link href="/our-story" className="hover:text-[#8C4A32]">
                  Our Story
                </Link>
              </li>
              <li>
                <Link href="/size-and-care" className="hover:text-[#8C4A32]">
                  Size & Care Guide
                </Link>
              </li>
              <li>
                <Link href="/shipping-and-returns" className="hover:text-[#8C4A32]">
                  Shipping & Returns
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#8C4A32]">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {(settings.dispatchHoursNote || settings.instagramHandle) && (
            <div className="md:col-span-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#6A635B]">
                Studio
              </p>
              {settings.dispatchHoursNote && (
                <p className="mt-4 text-xs leading-relaxed text-[#6A635B]">
                  {settings.dispatchHoursNote}
                </p>
              )}
              {settings.instagramHandle && (
                <p className="mt-3 text-xs text-[#6A635B]">{settings.instagramHandle}</p>
              )}
            </div>
          )}
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-[#E5E0D8] pt-6 text-[11px] text-[#6A635B] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {settings.storeName}.
            {footer?.bottomNote ? ` ${footer.bottomNote}` : ''}
          </p>
          <p>
            {[
              settings.shippingAndPayments.upiEnabled ? 'UPI' : '',
              settings.shippingAndPayments.cardEnabled ? 'Cards' : '',
              settings.shippingAndPayments.codEnabled ? 'Cash on Delivery' : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </div>
    </footer>
  );
}
