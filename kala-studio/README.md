# Kala Studio — Editorial Dress Storefront & Full-Control Studio CMS

A mobile-first dress e-commerce storefront and login-protected `/admin` dashboard built with Next.js (App Router), TypeScript, Tailwind CSS, Razorpay Payment Gateway (HMAC-SHA256 verified), and a central JSON database (`data/kala-db.json`).

## Quick Start

```powershell
cd kala-studio
npm run dev
```

- **Storefront**: http://localhost:3000
- **Admin Dashboard**: http://localhost:3000/admin

## Security & Payment Configuration (`.env.local`)

All credentials and payment secrets live strictly server-side in `.env.local` (excluded from Git via `.gitignore`):

- `ADMIN_EMAIL` — Admin login email
- `ADMIN_PASSWORD_HASH` — Salted `scrypt` password hash (`salt:derivedKeyHex`, verified with `crypto.timingSafeEqual`)
- `ADMIN_SESSION_SECRET` — 384-bit HMAC-SHA256 session & payment-quote signing secret
- `RAZORPAY_KEY_ID` — Razorpay Public Key ID (`rzp_test_...` or `rzp_live_...`)
- `RAZORPAY_KEY_SECRET` — Razorpay Secret Key (server-only, verifies payment signatures)
- `RAZORPAY_WEBHOOK_SECRET` — Optional Razorpay Webhook Secret for `/api/store/payment/webhook`
