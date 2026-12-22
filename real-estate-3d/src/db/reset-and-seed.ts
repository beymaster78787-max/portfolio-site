import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import {
  users,
  properties,
  apartmentFloors,
  unitsAndRooms,
  landPlots,
  hotspots,
  mediaAssets,
  inquiries,
  siteSettings,
} from "./schema";
import {
  INITIAL_PROPERTIES,
  INITIAL_INQUIRIES,
  INITIAL_SETTINGS,
  getInitialAdmin,
} from "@/lib/seed-data";

async function resetAndSeed() {
  const url = process.env.DATABASE_URL;
  if (!url || (!url.startsWith("postgres://") && !url.startsWith("postgresql://"))) {
    console.error("DATABASE_URL is not configured in .env.");
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: url,
    connectionTimeoutMillis: 5000,
  });

  console.log("Connecting to PostgreSQL and applying cutaway + scroll-tour schema...");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(`
      DROP TABLE IF EXISTS units_and_rooms CASCADE;
      DROP TABLE IF EXISTS apartment_floors CASCADE;
      DROP TABLE IF EXISTS land_plots CASCADE;
      DROP TABLE IF EXISTS media_assets CASCADE;
      DROP TABLE IF EXISTS hotspots CASCADE;
      DROP TABLE IF EXISTS apartment_rooms CASCADE;
      DROP TABLE IF EXISTS apartment_units CASCADE;
      DROP TABLE IF EXISTS inquiries CASCADE;
      DROP TABLE IF EXISTS properties CASCADE;
      DROP TABLE IF EXISTS site_settings CASCADE;
      DROP TABLE IF EXISTS users CASCADE;

      DROP TYPE IF EXISTS interactive_tour_type CASCADE;
      DROP TYPE IF EXISTS media_asset_type CASCADE;
      DROP TYPE IF EXISTS hotspot_target_type CASCADE;
      DROP TYPE IF EXISTS inquiry_status CASCADE;
      DROP TYPE IF EXISTS availability_status CASCADE;
      DROP TYPE IF EXISTS property_type CASCADE;
      DROP TYPE IF EXISTS user_role CASCADE;
    `);

    await client.query(`
      CREATE TYPE property_type AS ENUM ('apartment', 'land');
      CREATE TYPE availability_status AS ENUM ('available', 'reserved', 'sold');
      CREATE TYPE hotspot_target_type AS ENUM ('room', 'plot');
      CREATE TYPE media_asset_type AS ENUM ('brochure', 'gallery', 'video');
      CREATE TYPE inquiry_status AS ENUM ('new', 'in_progress', 'follow_up', 'resolved');
      CREATE TYPE user_role AS ENUM ('admin', 'editor');
      CREATE TYPE interactive_tour_type AS ENUM ('scroll_plot_selection', 'floor_to_room_3d_scroll');

      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role user_role NOT NULL DEFAULT 'admin',
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE properties (
        id TEXT PRIMARY KEY,
        type property_type NOT NULL,
        title TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        tagline TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL,
        city TEXT NOT NULL DEFAULT 'Bengaluru',
        price DOUBLE PRECISION NOT NULL,
        price_per_sqft DOUBLE PRECISION NOT NULL DEFAULT 0,
        dimensions TEXT NOT NULL,
        area_sqft DOUBLE PRECISION NOT NULL,
        bhk INTEGER,
        facing TEXT NOT NULL DEFAULT 'East',
        rera_number TEXT,
        possession TEXT,
        description TEXT NOT NULL,
        base_map_url TEXT NOT NULL,
        hero_media_url TEXT NOT NULL,
        exterior_image_url TEXT NOT NULL DEFAULT '/media/apartment-cutaway.jpg',
        apartment_cutaway_image_url TEXT NOT NULL DEFAULT '/media/apartment-cutaway.jpg',
        land_scroll_video_url TEXT,
        land_overhead_image_url TEXT NOT NULL DEFAULT '/media/land-masterplan.jpg',
        land_gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb,
        hero_video_url TEXT,
        brochure_url TEXT,
        interactive_tour_enabled BOOLEAN NOT NULL DEFAULT TRUE,
        interactive_tour_type interactive_tour_type NOT NULL DEFAULT 'floor_to_room_3d_scroll',
        interactive_tour_url TEXT,
        is_published BOOLEAN NOT NULL DEFAULT TRUE,
        status availability_status NOT NULL DEFAULT 'available',
        featured BOOLEAN NOT NULL DEFAULT TRUE,
        amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
        landmarks JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE apartment_floors (
        id TEXT PRIMARY KEY,
        property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
        floor_number INTEGER NOT NULL,
        label TEXT NOT NULL,
        floor_band_coords_json JSONB NOT NULL,
        exterior_band_coords_json JSONB NOT NULL,
        floor_plan_image_url TEXT NOT NULL,
        status availability_status NOT NULL DEFAULT 'available'
      );

      CREATE TABLE units_and_rooms (
        id TEXT PRIMARY KEY,
        floor_id TEXT NOT NULL REFERENCES apartment_floors(id) ON DELETE CASCADE,
        property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
        unit_number TEXT NOT NULL,
        room_name TEXT NOT NULL,
        dimensions TEXT NOT NULL,
        area_sqft DOUBLE PRECISION NOT NULL,
        price DOUBLE PRECISION NOT NULL,
        facing TEXT NOT NULL DEFAULT 'East',
        status availability_status NOT NULL DEFAULT 'available',
        target_image_url TEXT NOT NULL DEFAULT '/media/land-masterplan.jpg',
        x_percent DOUBLE PRECISION NOT NULL,
        y_percent DOUBLE PRECISION NOT NULL,
        width_percent DOUBLE PRECISION NOT NULL DEFAULT 14,
        height_percent DOUBLE PRECISION NOT NULL DEFAULT 14,
        room_hotspot_coords_json JSONB NOT NULL,
        scroll_tour_media_url TEXT NOT NULL,
        room_scroll_video_url TEXT,
        scroll_tour_video_url TEXT,
        external_tour_url TEXT,
        description TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE land_plots (
        id TEXT PRIMARY KEY,
        property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
        plot_number TEXT NOT NULL,
        label TEXT NOT NULL,
        dimensions TEXT NOT NULL,
        area_sqft DOUBLE PRECISION NOT NULL,
        price_per_sqft DOUBLE PRECISION NOT NULL,
        total_price DOUBLE PRECISION NOT NULL,
        facing TEXT NOT NULL DEFAULT 'East',
        status availability_status NOT NULL DEFAULT 'available',
        target_image_url TEXT NOT NULL DEFAULT '/media/land-masterplan.jpg',
        x_percent DOUBLE PRECISION NOT NULL,
        y_percent DOUBLE PRECISION NOT NULL,
        width_percent DOUBLE PRECISION NOT NULL DEFAULT 11,
        height_percent DOUBLE PRECISION NOT NULL DEFAULT 15,
        scroll_tour_media_url TEXT NOT NULL,
        scroll_tour_video_url TEXT,
        description TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE hotspots (
        id TEXT PRIMARY KEY,
        property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
        target_type hotspot_target_type NOT NULL,
        label TEXT NOT NULL,
        floor_or_plot_num TEXT NOT NULL,
        dimensions TEXT NOT NULL,
        area_sqft DOUBLE PRECISION NOT NULL,
        price DOUBLE PRECISION NOT NULL,
        facing TEXT NOT NULL DEFAULT 'East',
        status availability_status NOT NULL DEFAULT 'available',
        target_image_url TEXT NOT NULL DEFAULT '/media/land-masterplan.jpg',
        x_percent DOUBLE PRECISION NOT NULL,
        y_percent DOUBLE PRECISION NOT NULL,
        width_percent DOUBLE PRECISION NOT NULL DEFAULT 12,
        height_percent DOUBLE PRECISION NOT NULL DEFAULT 10,
        image_url TEXT NOT NULL,
        video_url TEXT,
        description TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE media_assets (
        id TEXT PRIMARY KEY,
        property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
        asset_type media_asset_type NOT NULL,
        file_url TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE inquiries (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        interest_type TEXT NOT NULL DEFAULT 'apartment',
        property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
        property_title TEXT,
        selected_ref TEXT,
        message TEXT NOT NULL,
        status inquiry_status NOT NULL DEFAULT 'new',
        admin_notes TEXT DEFAULT '',
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE site_settings (
        id TEXT PRIMARY KEY,
        company_name TEXT NOT NULL DEFAULT 'Aurelia Estates',
        tagline TEXT NOT NULL DEFAULT 'Architectural Residences & Prime Plotted Land',
        phone TEXT NOT NULL DEFAULT '+91 98765 43210',
        whatsapp TEXT NOT NULL DEFAULT '919876543210',
        support_email TEXT NOT NULL DEFAULT 'concierge@aureliaestates.com',
        sales_hotline TEXT NOT NULL DEFAULT '+91 80 4123 9000',
        office_address TEXT NOT NULL DEFAULT 'Level 9, Horizon Tower, Outer Ring Road, Bengaluru 560103',
        working_hours TEXT NOT NULL DEFAULT 'Mon – Sun · 9:30 AM – 7:00 PM IST',
        social_links_json JSONB NOT NULL DEFAULT '{"instagram":"https://instagram.com","linkedin":"https://linkedin.com","youtube":"https://youtube.com"}'::jsonb,
        banner_enabled BOOLEAN NOT NULL DEFAULT TRUE,
        banner_text TEXT NOT NULL DEFAULT '',
        banner_link TEXT NOT NULL DEFAULT '/listings',
        hero_banner_enabled BOOLEAN NOT NULL DEFAULT TRUE,
        hero_banner_media_url TEXT NOT NULL DEFAULT '/media/hero-apartment.jpg',
        hero_banner_mobile_url TEXT NOT NULL DEFAULT '/media/aurelia-crest-exterior.jpg',
        hero_banner_title TEXT NOT NULL DEFAULT 'Architectural Sky Residences & Freehold Plotted Estates',
        hero_banner_subtitle TEXT NOT NULL DEFAULT '',
        hero_banner_cta_text TEXT NOT NULL DEFAULT 'Search Properties',
        hero_banner_cta_link TEXT NOT NULL DEFAULT '/listings',
        stat_projects TEXT NOT NULL DEFAULT '28+',
        stat_plots_sold TEXT NOT NULL DEFAULT '1,420+',
        stat_happy_clients TEXT NOT NULL DEFAULT '3,800+',
        contact_page_content JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    await client.query("COMMIT");
    console.log("PostgreSQL tables created cleanly.");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const db = drizzle(pool, { schema });

  const admin = getInitialAdmin();
  await db.insert(users).values({
    id: admin.id,
    email: admin.email,
    name: admin.name,
    passwordHash: admin.passwordHash,
    role: admin.role,
  });

  await db.insert(siteSettings).values({
    id: INITIAL_SETTINGS.id,
    companyName: INITIAL_SETTINGS.companyName,
    tagline: INITIAL_SETTINGS.tagline,
    phone: INITIAL_SETTINGS.phone,
    whatsapp: INITIAL_SETTINGS.whatsapp,
    supportEmail: INITIAL_SETTINGS.supportEmail,
    salesHotline: INITIAL_SETTINGS.salesHotline,
    officeAddress: INITIAL_SETTINGS.officeAddress,
    workingHours: INITIAL_SETTINGS.workingHours,
    socialLinksJson: INITIAL_SETTINGS.socialLinksJson,
    bannerEnabled: INITIAL_SETTINGS.bannerEnabled,
    bannerText: INITIAL_SETTINGS.bannerText,
    bannerLink: INITIAL_SETTINGS.bannerLink,
    heroBannerEnabled: INITIAL_SETTINGS.heroBannerEnabled,
    heroBannerMediaUrl: INITIAL_SETTINGS.heroBannerMediaUrl,
    heroBannerMobileUrl: INITIAL_SETTINGS.heroBannerMobileUrl,
    heroBannerTitle: INITIAL_SETTINGS.heroBannerTitle,
    heroBannerSubtitle: INITIAL_SETTINGS.heroBannerSubtitle,
    heroBannerCtaText: INITIAL_SETTINGS.heroBannerCtaText,
    heroBannerCtaLink: INITIAL_SETTINGS.heroBannerCtaLink,
    statProjects: INITIAL_SETTINGS.statProjects,
    statPlotsSold: INITIAL_SETTINGS.statPlotsSold,
    statHappyClients: INITIAL_SETTINGS.statHappyClients,
    contactPageContent: INITIAL_SETTINGS.contactPageContent,
  });

  for (const prop of INITIAL_PROPERTIES) {
    await db.insert(properties).values({
      id: prop.id,
      type: prop.type,
      title: prop.title,
      slug: prop.slug,
      tagline: prop.tagline,
      location: prop.location,
      city: prop.city,
      price: prop.price,
      pricePerSqFt: prop.pricePerSqFt,
      dimensions: prop.dimensions,
      areaSqFt: prop.areaSqFt,
      bhk: prop.bhk ?? null,
      facing: prop.facing,
      reraNumber: prop.reraNumber ?? null,
      possession: prop.possession ?? null,
      description: prop.description,
      baseMapUrl: prop.baseMapUrl,
      heroMediaUrl: prop.heroMediaUrl,
      exteriorImageUrl: prop.exteriorImageUrl,
      apartmentCutawayImageUrl: prop.apartmentCutawayImageUrl,
      landScrollVideoUrl: prop.landScrollVideoUrl ?? null,
      landOverheadImageUrl: prop.landOverheadImageUrl,
      landGalleryImages: prop.landGalleryImages,
      heroVideoUrl: prop.heroVideoUrl ?? null,
      brochureUrl: prop.brochureUrl ?? null,
      interactiveTourEnabled: prop.interactiveTourEnabled,
      interactiveTourType: prop.interactiveTourType,
      interactiveTourUrl: prop.interactiveTourUrl ?? null,
      isPublished: prop.isPublished,
      status: prop.status,
      featured: prop.featured,
      amenities: prop.amenities,
      landmarks: prop.landmarks,
    });

    for (const fl of prop.floors) {
      await db.insert(apartmentFloors).values({
        id: fl.id,
        propertyId: prop.id,
        floorNumber: fl.floorNumber,
        label: fl.label,
        floorBandCoordsJson: fl.floorBandCoordsJson,
        exteriorBandCoordsJson: fl.exteriorBandCoordsJson,
        floorPlanImageUrl: fl.floorPlanImageUrl,
        status: fl.status,
      });
      for (const rm of fl.rooms) {
        await db.insert(unitsAndRooms).values({
          ...rm,
          roomScrollVideoUrl: rm.roomScrollVideoUrl ?? null,
          scrollTourVideoUrl: rm.scrollTourVideoUrl ?? null,
          externalTourUrl: rm.externalTourUrl ?? null,
        });
      }
    }

    for (const lp of prop.landPlots) {
      await db.insert(landPlots).values({
        ...lp,
        targetImageUrl: lp.targetImageUrl || prop.landOverheadImageUrl,
        scrollTourVideoUrl: lp.scrollTourVideoUrl ?? null,
      });
    }

    for (const hs of prop.hotspots) {
      await db.insert(hotspots).values({
        ...hs,
        videoUrl: hs.videoUrl ?? null,
      });
    }

    for (const asset of prop.mediaAssets) {
      await db.insert(mediaAssets).values({
        id: asset.id,
        propertyId: prop.id,
        assetType: asset.assetType,
        fileUrl: asset.fileUrl,
        mimeType: asset.mimeType,
      });
    }
  }

  for (const inq of INITIAL_INQUIRIES) {
    await db.insert(inquiries).values({
      id: inq.id,
      name: inq.name,
      phone: inq.phone,
      email: inq.email,
      interestType: inq.interestType,
      propertyId: inq.propertyId ?? null,
      propertyTitle: inq.propertyTitle ?? null,
      selectedRef: inq.selectedRef ?? null,
      message: inq.message,
      status: inq.status,
      adminNotes: inq.adminNotes ?? "",
    });
  }

  await pool.end();
  console.log("PostgreSQL schema & seed synced! Cutaway floors, room scroll videos, and land scroll-flyovers are live.");
}

resetAndSeed().catch((err) => {
  console.error("Database reset & seed failed:", err);
  process.exit(1);
});
