import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address").max(160),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  turnstileToken: z.string().optional().nullable(),
});

export const inquirySchema = z.object({
  name: z.string().min(2, "Please enter your full name").max(100),
  phone: z.string().min(7, "Enter a valid phone / WhatsApp number").max(24),
  email: z.string().email("Enter a valid email address").max(160),
  interestType: z.string().max(40).default("apartment"),
  propertyId: z.string().max(80).optional().nullable(),
  propertyTitle: z.string().max(160).optional().nullable(),
  selectedRef: z.string().max(160).optional().nullable(),
  message: z.string().min(5, "Please add a brief message").max(1500),
  turnstileToken: z.string().optional().nullable(),
});

export const inquiryUpdateSchema = z.object({
  status: z.enum(["new", "in_progress", "follow_up", "resolved"]),
  adminNotes: z.string().max(1000).optional().nullable(),
});

export const contactFaqItemSchema = z.object({
  id: z.string().min(1).max(80),
  question: z.string().min(2).max(240),
  answer: z.string().min(2).max(1200),
});

export const contactInterestOptionSchema = z.object({
  value: z.string().min(1).max(50),
  label: z.string().min(1).max(100),
});

export const contactPageContentSchema = z.object({
  heroTitle: z.string().min(2).max(180),
  heroSubtitle: z.string().max(500),
  heroBannerImageUrl: z.string().min(1).max(500),
  showAgencyStory: z.boolean().default(true),
  storyHeading: z.string().max(180),
  storyBody: z.string().max(2500),
  supportIntroHeading: z.string().max(180),
  supportIntroBody: z.string().max(1500),
  showMap: z.boolean().default(true),
  mapLatitude: z.number().min(-90).max(90),
  mapLongitude: z.number().min(-180).max(180),
  mapPinLabel: z.string().min(1).max(140),
  mapEmbedUrl: z.string().max(600).default(""),
  showFaq: z.boolean().default(true),
  faqHeading: z.string().max(160),
  faqSubheading: z.string().max(320),
  faqs: z.array(contactFaqItemSchema).max(30).default([]),
  formHeading: z.string().min(2).max(140),
  formSubheading: z.string().max(300),
  formCtaLabel: z.string().min(2).max(80),
  interestOptions: z.array(contactInterestOptionSchema).min(1).max(12),
  showWorkingHours: z.boolean().default(true),
  showWhatsappButton: z.boolean().default(true),
});

export const siteSettingsSchema = z.object({
  companyName: z.string().min(2).max(100),
  tagline: z.string().min(4).max(200),
  phone: z.string().min(7).max(30),
  whatsapp: z
    .string()
    .regex(/^\d{8,15}$/, "Use digits only with country code (e.g. 919876543210)"),
  supportEmail: z.string().email().max(160),
  salesHotline: z.string().min(7).max(30),
  officeAddress: z.string().min(5).max(300),
  workingHours: z.string().min(4).max(120),
  socialLinksJson: z.object({
    instagram: z.string().max(250),
    linkedin: z.string().max(250),
    youtube: z.string().max(250),
  }),
  bannerEnabled: z.boolean(),
  bannerText: z.string().max(260),
  bannerLink: z.string().max(200),
  heroBannerEnabled: z.boolean().default(true),
  heroBannerMediaUrl: z.string().min(1).max(500),
  heroBannerMobileUrl: z.string().max(500).default("/media/aurelia-crest-exterior.jpg"),
  heroBannerTitle: z.string().min(2).max(180),
  heroBannerSubtitle: z.string().max(400),
  heroBannerCtaText: z.string().min(1).max(60),
  heroBannerCtaLink: z.string().min(1).max(200),
  statProjects: z.string().max(20),
  statPlotsSold: z.string().max(20),
  statHappyClients: z.string().max(20),
  contactPageContent: contactPageContentSchema.optional(),
});

export const heroBannerPatchSchema = z.object({
  heroBannerEnabled: z.boolean(),
  heroBannerMediaUrl: z.string().min(1).max(500),
  heroBannerMobileUrl: z.string().max(500).default("/media/aurelia-crest-exterior.jpg"),
  heroBannerTitle: z.string().min(2).max(180),
  heroBannerSubtitle: z.string().max(400),
  heroBannerCtaText: z.string().min(1).max(60),
  heroBannerCtaLink: z.string().min(1).max(200),
});

export const landGalleryImageSchema = z.object({
  id: z.string().min(1).max(80),
  url: z.string().min(1).max(500),
  caption: z.string().max(160).default(""),
});

export const propertyCreateSchema = z.object({
  type: z.enum(["apartment", "land"]),
  title: z.string().min(3).max(140),
  slug: z.string().max(100).optional(),
  tagline: z.string().max(220).default(""),
  location: z.string().min(2).max(120),
  city: z.string().min(2).max(80).default("Bengaluru"),
  price: z.number().positive(),
  pricePerSqFt: z.number().nonnegative().default(0),
  dimensions: z.string().min(2).max(80),
  areaSqFt: z.number().positive(),
  bhk: z.number().int().min(1).max(10).optional().nullable(),
  facing: z.string().max(40).default("East"),
  reraNumber: z.string().max(80).optional().nullable(),
  possession: z.string().max(80).optional().nullable(),
  description: z.string().min(10).max(2500),
  baseMapUrl: z.string().max(500).default("/media/apartment-floorplan.jpg"),
  heroMediaUrl: z.string().max(500).default("/media/hero-apartment.jpg"),
  exteriorImageUrl: z.string().max(500).default("/media/apartment-cutaway.jpg"),
  apartmentCutawayImageUrl: z
    .string()
    .max(500)
    .default("/media/apartment-cutaway.jpg"),
  landScrollVideoUrl: z.string().max(500).optional().nullable(),
  landOverheadImageUrl: z
    .string()
    .max(500)
    .default("/media/land-masterplan.jpg"),
  landGalleryImages: z.array(landGalleryImageSchema).optional(),
  heroVideoUrl: z.string().max(500).optional().nullable(),
  brochureUrl: z.string().max(500).optional().nullable(),
  interactiveTourEnabled: z.boolean().default(true),
  interactiveTourType: z
    .enum(["scroll_plot_selection", "floor_to_room_3d_scroll"])
    .optional(),
  interactiveTourUrl: z.string().max(500).optional().nullable(),
  isPublished: z.boolean().default(true),
  status: z.enum(["available", "reserved", "sold"]).default("available"),
  featured: z.boolean().default(true),
  amenities: z.array(z.string().max(80)).default([]),
});

export const propertyPatchSchema = z.object({
  status: z.enum(["available", "reserved", "sold"]).optional(),
  slug: z.string().min(2).max(100).optional(),
  baseMapUrl: z.string().max(500).optional(),
  heroMediaUrl: z.string().max(500).optional(),
  exteriorImageUrl: z.string().max(500).optional(),
  apartmentCutawayImageUrl: z.string().max(500).optional(),
  landScrollVideoUrl: z.string().max(500).optional().nullable(),
  landOverheadImageUrl: z.string().max(500).optional(),
  landGalleryImages: z.array(landGalleryImageSchema).optional(),
  heroVideoUrl: z.string().max(500).optional().nullable(),
  brochureUrl: z.string().max(500).optional().nullable(),
  interactiveTourEnabled: z.boolean().optional(),
  interactiveTourType: z
    .enum(["scroll_plot_selection", "floor_to_room_3d_scroll"])
    .optional(),
  interactiveTourUrl: z.string().max(500).optional().nullable(),
  isPublished: z.boolean().optional(),
  featured: z.boolean().optional(),
  title: z.string().min(2).max(140).optional(),
  tagline: z.string().max(220).optional(),
  location: z.string().min(2).max(120).optional(),
  city: z.string().max(80).optional(),
  price: z.number().positive().optional(),
  pricePerSqFt: z.number().nonnegative().optional(),
  areaSqFt: z.number().positive().optional(),
  bhk: z.number().int().min(1).max(10).optional().nullable(),
  dimensions: z.string().max(80).optional(),
  facing: z.string().max(40).optional(),
  reraNumber: z.string().max(80).optional().nullable(),
  possession: z.string().max(80).optional().nullable(),
  description: z.string().max(2500).optional(),
  amenities: z.array(z.string().max(80)).optional(),
});

const bandCoordsSchema = z.object({
  topPercent: z.number().min(0).max(100),
  heightPercent: z.number().min(2).max(50),
  leftPercent: z.number().min(0).max(100),
  widthPercent: z.number().min(5).max(100),
});

export const floorCreateSchema = z.object({
  propertyId: z.string().min(1).max(80),
  floorNumber: z.number().int().min(0).max(120),
  label: z.string().min(1).max(120),
  floorBandCoordsJson: bandCoordsSchema.optional(),
  exteriorBandCoordsJson: bandCoordsSchema,
  floorPlanImageUrl: z.string().min(1).max(500),
  status: z.enum(["available", "reserved", "sold"]).default("available"),
});

export const floorPatchSchema = z.object({
  floorNumber: z.number().int().min(0).max(120).optional(),
  label: z.string().min(1).max(120).optional(),
  floorBandCoordsJson: bandCoordsSchema.optional(),
  exteriorBandCoordsJson: bandCoordsSchema.optional(),
  floorPlanImageUrl: z.string().min(1).max(500).optional(),
  status: z.enum(["available", "reserved", "sold"]).optional(),
});

const roomCoordsSchema = z.object({
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
  widthPercent: z.number().min(2).max(60).default(14),
  heightPercent: z.number().min(2).max(60).default(14),
});

export const unitRoomCreateSchema = z.object({
  floorId: z.string().min(1).max(80),
  propertyId: z.string().min(1).max(80),
  unitNumber: z.string().min(1).max(40),
  roomName: z.string().min(1).max(100),
  dimensions: z.string().min(1).max(60),
  areaSqFt: z.number().positive(),
  price: z.number().nonnegative(),
  facing: z.string().max(40).default("East"),
  status: z.enum(["available", "reserved", "sold"]).default("available"),
  targetImageUrl: z
    .string()
    .min(1)
    .max(500)
    .default("/media/land-masterplan.jpg"),
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
  widthPercent: z.number().min(2).max(60).default(14),
  heightPercent: z.number().min(2).max(60).default(14),
  roomHotspotCoordsJson: roomCoordsSchema.optional(),
  scrollTourMediaUrl: z.string().min(1).max(500),
  roomScrollVideoUrl: z.string().max(500).optional().nullable(),
  scrollTourVideoUrl: z.string().max(500).optional().nullable(),
  externalTourUrl: z.string().max(500).optional().nullable(),
  description: z.string().max(800).default(""),
});

export const unitRoomPatchSchema = unitRoomCreateSchema
  .omit({ floorId: true, propertyId: true })
  .partial();

export const landPlotCreateSchema = z.object({
  propertyId: z.string().min(1).max(80),
  plotNumber: z.string().min(1).max(40),
  label: z.string().min(1).max(100),
  dimensions: z.string().min(1).max(60),
  areaSqFt: z.number().positive(),
  pricePerSqFt: z.number().nonnegative(),
  totalPrice: z.number().nonnegative(),
  facing: z.string().max(40).default("East"),
  status: z.enum(["available", "reserved", "sold"]).default("available"),
  targetImageUrl: z
    .string()
    .min(1)
    .max(500)
    .default("/media/land-masterplan.jpg"),
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
  widthPercent: z.number().min(2).max(60).default(11),
  heightPercent: z.number().min(2).max(60).default(15),
  scrollTourMediaUrl: z.string().min(1).max(500),
  scrollTourVideoUrl: z.string().max(500).optional().nullable(),
  description: z.string().max(800).default(""),
});

export const landPlotPatchSchema = landPlotCreateSchema
  .omit({ propertyId: true })
  .partial();

export const hotspotCreateSchema = z.object({
  propertyId: z.string().min(1).max(80),
  targetType: z.enum(["room", "plot"]),
  label: z.string().min(1).max(100),
  floorOrPlotNum: z.string().min(1).max(40),
  dimensions: z.string().min(1).max(60),
  areaSqFt: z.number().positive(),
  price: z.number().nonnegative(),
  facing: z.string().max(40).default("East"),
  status: z.enum(["available", "reserved", "sold"]).default("available"),
  targetImageUrl: z
    .string()
    .min(1)
    .max(500)
    .default("/media/land-masterplan.jpg"),
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
  widthPercent: z.number().min(2).max(60).default(12),
  heightPercent: z.number().min(2).max(60).default(10),
  imageUrl: z.string().min(1).max(500),
  videoUrl: z.string().max(500).optional().nullable(),
  description: z.string().max(600).default(""),
});

export const hotspotPatchSchema = hotspotCreateSchema
  .omit({ propertyId: true, targetType: true })
  .partial();
