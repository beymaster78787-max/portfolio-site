import {
  pgTable,
  pgEnum,
  text,
  integer,
  doublePrecision,
  boolean,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";
import {
  LandmarkDTO,
  SocialLinksDTO,
  FloorBandCoordsDTO,
  RoomHotspotCoordsDTO,
  LandGalleryImageDTO,
  ContactPageContentDTO,
} from "@/lib/types";

export const propertyTypeEnum = pgEnum("property_type", ["apartment", "land"]);
export const availabilityStatusEnum = pgEnum("availability_status", [
  "available",
  "reserved",
  "sold",
]);
export const hotspotTargetEnum = pgEnum("hotspot_target_type", ["room", "plot"]);
export const mediaAssetTypeEnum = pgEnum("media_asset_type", [
  "brochure",
  "gallery",
  "video",
]);
export const inquiryStatusEnum = pgEnum("inquiry_status", [
  "new",
  "in_progress",
  "follow_up",
  "resolved",
]);
export const userRoleEnum = pgEnum("user_role", ["admin", "editor"]);
export const interactiveTourTypeEnum = pgEnum("interactive_tour_type", [
  "scroll_plot_selection",
  "floor_to_room_3d_scroll",
]);

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull().default("admin"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const properties = pgTable("properties", {
  id: text("id").primaryKey(),
  type: propertyTypeEnum("type").notNull(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  tagline: text("tagline").notNull().default(""),
  location: text("location").notNull(),
  city: text("city").notNull().default("Bengaluru"),
  price: doublePrecision("price").notNull(),
  pricePerSqFt: doublePrecision("price_per_sqft").notNull().default(0),
  dimensions: text("dimensions").notNull(),
  areaSqFt: doublePrecision("area_sqft").notNull(),
  bhk: integer("bhk"),
  facing: text("facing").notNull().default("East"),
  reraNumber: text("rera_number"),
  possession: text("possession"),
  description: text("description").notNull(),
  baseMapUrl: text("base_map_url").notNull(),
  heroMediaUrl: text("hero_media_url").notNull(),
  exteriorImageUrl: text("exterior_image_url")
    .notNull()
    .default("/media/apartment-cutaway.jpg"),
  apartmentCutawayImageUrl: text("apartment_cutaway_image_url")
    .notNull()
    .default("/media/apartment-cutaway.jpg"),
  landScrollVideoUrl: text("land_scroll_video_url"),
  landOverheadImageUrl: text("land_overhead_image_url")
    .notNull()
    .default("/media/land-masterplan.jpg"),
  landGalleryImages: jsonb("land_gallery_images")
    .$type<LandGalleryImageDTO[]>()
    .notNull()
    .default([]),
  heroVideoUrl: text("hero_video_url"),
  brochureUrl: text("brochure_url"),
  interactiveTourEnabled: boolean("interactive_tour_enabled")
    .notNull()
    .default(true),
  interactiveTourType: interactiveTourTypeEnum("interactive_tour_type")
    .notNull()
    .default("floor_to_room_3d_scroll"),
  interactiveTourUrl: text("interactive_tour_url"),
  isPublished: boolean("is_published").notNull().default(true),
  status: availabilityStatusEnum("status").notNull().default("available"),
  featured: boolean("featured").notNull().default(true),
  amenities: jsonb("amenities").$type<string[]>().notNull().default([]),
  landmarks: jsonb("landmarks").$type<LandmarkDTO[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const apartmentFloors = pgTable("apartment_floors", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  floorNumber: integer("floor_number").notNull(),
  label: text("label").notNull(),
  floorBandCoordsJson: jsonb("floor_band_coords_json")
    .$type<FloorBandCoordsDTO>()
    .notNull(),
  exteriorBandCoordsJson: jsonb("exterior_band_coords_json")
    .$type<FloorBandCoordsDTO>()
    .notNull(),
  floorPlanImageUrl: text("floor_plan_image_url").notNull(),
  status: availabilityStatusEnum("status").notNull().default("available"),
});

export const unitsAndRooms = pgTable("units_and_rooms", {
  id: text("id").primaryKey(),
  floorId: text("floor_id")
    .notNull()
    .references(() => apartmentFloors.id, { onDelete: "cascade" }),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  unitNumber: text("unit_number").notNull(),
  roomName: text("room_name").notNull(),
  dimensions: text("dimensions").notNull(),
  areaSqFt: doublePrecision("area_sqft").notNull(),
  price: doublePrecision("price").notNull(),
  facing: text("facing").notNull().default("East"),
  status: availabilityStatusEnum("status").notNull().default("available"),
  targetImageUrl: text("target_image_url")
    .notNull()
    .default("/media/land-masterplan.jpg"),
  xPercent: doublePrecision("x_percent").notNull(),
  yPercent: doublePrecision("y_percent").notNull(),
  widthPercent: doublePrecision("width_percent").notNull().default(14),
  heightPercent: doublePrecision("height_percent").notNull().default(14),
  roomHotspotCoordsJson: jsonb("room_hotspot_coords_json")
    .$type<RoomHotspotCoordsDTO>()
    .notNull(),
  scrollTourMediaUrl: text("scroll_tour_media_url").notNull(),
  roomScrollVideoUrl: text("room_scroll_video_url"),
  scrollTourVideoUrl: text("scroll_tour_video_url"),
  externalTourUrl: text("external_tour_url"),
  description: text("description").notNull().default(""),
});

export const landPlots = pgTable("land_plots", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  plotNumber: text("plot_number").notNull(),
  label: text("label").notNull(),
  dimensions: text("dimensions").notNull(),
  areaSqFt: doublePrecision("area_sqft").notNull(),
  pricePerSqFt: doublePrecision("price_per_sqft").notNull(),
  totalPrice: doublePrecision("total_price").notNull(),
  facing: text("facing").notNull().default("East"),
  status: availabilityStatusEnum("status").notNull().default("available"),
  targetImageUrl: text("target_image_url")
    .notNull()
    .default("/media/land-masterplan.jpg"),
  xPercent: doublePrecision("x_percent").notNull(),
  yPercent: doublePrecision("y_percent").notNull(),
  widthPercent: doublePrecision("width_percent").notNull().default(11),
  heightPercent: doublePrecision("height_percent").notNull().default(15),
  scrollTourMediaUrl: text("scroll_tour_media_url").notNull(),
  scrollTourVideoUrl: text("scroll_tour_video_url"),
  description: text("description").notNull().default(""),
});

export const hotspots = pgTable("hotspots", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  targetType: hotspotTargetEnum("target_type").notNull(),
  label: text("label").notNull(),
  floorOrPlotNum: text("floor_or_plot_num").notNull(),
  dimensions: text("dimensions").notNull(),
  areaSqFt: doublePrecision("area_sqft").notNull(),
  price: doublePrecision("price").notNull(),
  facing: text("facing").notNull().default("East"),
  status: availabilityStatusEnum("status").notNull().default("available"),
  targetImageUrl: text("target_image_url")
    .notNull()
    .default("/media/land-masterplan.jpg"),
  xPercent: doublePrecision("x_percent").notNull(),
  yPercent: doublePrecision("y_percent").notNull(),
  widthPercent: doublePrecision("width_percent").notNull().default(12),
  heightPercent: doublePrecision("height_percent").notNull().default(10),
  imageUrl: text("image_url").notNull(),
  videoUrl: text("video_url"),
  description: text("description").notNull().default(""),
});

export const mediaAssets = pgTable("media_assets", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  assetType: mediaAssetTypeEnum("asset_type").notNull(),
  fileUrl: text("file_url").notNull(),
  mimeType: text("mime_type").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const inquiries = pgTable("inquiries", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  interestType: text("interest_type").notNull().default("apartment"),
  propertyId: text("property_id").references(() => properties.id, {
    onDelete: "set null",
  }),
  propertyTitle: text("property_title"),
  selectedRef: text("selected_ref"),
  message: text("message").notNull(),
  status: inquiryStatusEnum("status").notNull().default("new"),
  adminNotes: text("admin_notes").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const siteSettings = pgTable("site_settings", {
  id: text("id").primaryKey(),
  companyName: text("company_name").notNull().default("Aurelia Estates"),
  tagline: text("tagline")
    .notNull()
    .default("Architectural Residences & Prime Plotted Land"),
  phone: text("phone").notNull().default("+91 98765 43210"),
  whatsapp: text("whatsapp").notNull().default("919876543210"),
  supportEmail: text("support_email")
    .notNull()
    .default("concierge@aureliaestates.com"),
  salesHotline: text("sales_hotline").notNull().default("+91 80 4123 9000"),
  officeAddress: text("office_address")
    .notNull()
    .default("Level 9, Horizon Tower, Outer Ring Road, Bengaluru 560103"),
  workingHours: text("working_hours")
    .notNull()
    .default("Mon – Sun · 9:30 AM – 7:00 PM IST"),
  socialLinksJson: jsonb("social_links_json")
    .$type<SocialLinksDTO>()
    .notNull()
    .default({
      instagram: "https://instagram.com",
      linkedin: "https://linkedin.com",
      youtube: "https://youtube.com",
    }),
  bannerEnabled: boolean("banner_enabled").notNull().default(true),
  bannerText: text("banner_text")
    .notNull()
    .default(
      "Festive Release: Private Guided Site Visits & Zero Floor-Rise Charges on Select Residences."
    ),
  bannerLink: text("banner_link").notNull().default("/listings"),
  heroBannerEnabled: boolean("hero_banner_enabled").notNull().default(true),
  heroBannerMediaUrl: text("hero_banner_media_url")
    .notNull()
    .default("/media/hero-apartment.jpg"),
  heroBannerMobileUrl: text("hero_banner_mobile_url")
    .notNull()
    .default("/media/aurelia-crest-exterior.jpg"),
  heroBannerTitle: text("hero_banner_title")
    .notNull()
    .default("Architectural Sky Residences & Freehold Plotted Estates"),
  heroBannerSubtitle: text("hero_banner_subtitle")
    .notNull()
    .default(
      "Experience interactive cutaway floor-to-room walkthroughs and high-altitude master land layouts — backed by 100% RERA-verified titles."
    ),
  heroBannerCtaText: text("hero_banner_cta_text")
    .notNull()
    .default("Search Properties"),
  heroBannerCtaLink: text("hero_banner_cta_link").notNull().default("/listings"),
  statProjects: text("stat_projects").notNull().default("28+"),
  statPlotsSold: text("stat_plots_sold").notNull().default("1,420+"),
  statHappyClients: text("stat_happy_clients").notNull().default("3,800+"),
  contactPageContent: jsonb("contact_page_content")
    .$type<ContactPageContentDTO>()
    .notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
