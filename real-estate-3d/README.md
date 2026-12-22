# Aurelia Estates — 3D Real Estate Portfolio Web Application

Modern, responsive 3D real estate storefront and portfolio management system for selling **Apartments** and **Land / Villa Plots**, built with **Next.js (App Router) + TypeScript + Tailwind CSS + Three.js / React Three Fiber** and **PostgreSQL via Drizzle ORM**.

## Highlights

- **3D Storefront Homepage (`/`)**: Full-screen interactive Three.js campus (Apartment Tower + Plotted Estate) responding to mouse parallax, scroll, and Quick Mode Switcher (`Apartments` / `Land & Plots`), plus Search & Quick Filter Bar, Featured 3D tilt cards, How It Works, Trust stats, live Announcement Banner, and dynamic Floating WhatsApp / Call Help Desk button.
- **Listings Directory (`/listings`)**: Category tabs, price & size sliders (with `sq.ft.` / `cents` / `acres` unit switcher), BHK, facing, availability, Shortlist (`localStorage`), 2–3 property **Side-by-Side Comparison Modal**, and toggle between **Grid View** and **Interactive 3D Layout Overview**.
- **Apartment Detail & 3D Room Selection (`/apartments/[slug]`)**:
  - Orbit around the 5-story architectural building and click any **Floor & Unit** (`AVAILABLE` / `RESERVED` / `SOLD`).
  - Switch to **3D Room Cutaway Selector** to click individual rooms (`Living Room`, `Kitchen`, `Master Bedroom`, `Balcony`, `Dining Lounge`).
  - **2D-to-3D Spatial Room Viewer**: Projects admin-uploaded 2D room photos onto an interactive 360° 3D stage with room hotspot pins, Morning/Noon/Evening/Night sun presets, Reset View, Fullscreen, and 2D photo mode.
  - Interactive **EMI & Budget Calculator**, downloadable floor-plan specification sheet, and pre-filled **"Book a Viewing / Hold This Unit"** form.
- **Land / Plot Detail & 3D Master Plan (`/land/[slug]`)**:
  - Bird's-eye 3D terrain with roads, central park, gatehouse, trees, and clickable numbered plots (**Green = Available**, **Yellow = Reserved**, **Red = Sold**).
  - **2D-to-3D Ground-Level Site Preview**, nearby landmarks, EMI planner, and pre-filled **"Schedule Site Visit"** form.
- **About & Live Help Desk (`/contact`)**: Architectural governance overview, live contact details pulled from `site_settings`, WhatsApp concierge link, and Help Desk inquiry form.
- **Admin Dashboard (`/admin` & `/admin/login`)**:
  - Manage Apartments, Land listings, individual 3D Unit & Plot availability statuses, 2D-to-3D Room & Site photo uploads, Customer Inquiries, Top Announcement Banner, and **Contact & Help Desk (`site_settings`)**.
- **Security Hardening**:
  - Native `crypto.scrypt` password hashing + timing-safe verification
  - HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax`, `Secure` (in prod) session cookies
  - Sliding-window API rate limiting on `/api/auth/login` and `/api/inquiries`
  - Strict `zod` payload validation & text sanitization across all API routes
  - Magic-byte header verification + 5 MB cap + UUID filename isolation on `/api/admin/upload`
  - Hardened HTTP security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`)

---

## Quick Start

```bash
cd real-estate-3d
cp .env.example .env
npm install
```

### Option A: Run Immediately (Zero-Config Local Demo Mode)
If `DATABASE_URL` is not yet running, the data layer automatically serves from a seeded local store so all 3D viewers, inquiries, and admin edits work right out of the box:

```bash
npm run dev
```

### Option B: Full PostgreSQL Database Setup (Recommended for Production)

1. Start PostgreSQL (via Docker Compose or local PostgreSQL 16+):
   ```bash
   docker compose up -d
   ```
2. Push the Drizzle PostgreSQL schema and seed initial 3D properties, units, rooms, plots, settings, and admin user:
   ```bash
   npm run db:push
   npm run db:seed
   npm run dev
   ```

Open `http://localhost:3000` (Admin Console: `http://localhost:3000/admin/login`).
Default local admin credentials (change in `.env`): `admin@aureliaestates.com` / `ChangeMe@2026!`.
