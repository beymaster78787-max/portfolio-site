export type PropertyType = "apartment" | "land";
export type AvailabilityStatus = "available" | "reserved" | "sold";
export type HotspotTargetType = "room" | "plot";
export type MediaAssetType = "brochure" | "gallery" | "video";
export type InquiryStatus = "new" | "in_progress" | "follow_up" | "resolved";
export type InteractiveTourType =
  | "scroll_plot_selection"
  | "floor_to_room_3d_scroll";

export interface LandmarkDTO {
  label: string;
  distance: string;
  category: "road" | "school" | "hospital" | "transit" | "tech";
}

export interface SocialLinksDTO {
  instagram: string;
  linkedin: string;
  youtube: string;
}

export interface FloorBandCoordsDTO {
  topPercent: number;
  heightPercent: number;
  leftPercent: number;
  widthPercent: number;
}

export interface RoomHotspotCoordsDTO {
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
}

export interface UnitRoomDTO {
  id: string;
  floorId: string;
  propertyId: string;
  unitNumber: string;
  roomName: string;
  dimensions: string;
  areaSqFt: number;
  price: number;
  facing: string;
  status: AvailabilityStatus;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  roomHotspotCoordsJson: RoomHotspotCoordsDTO;
  scrollTourMediaUrl: string;
  roomScrollVideoUrl?: string | null;
  scrollTourVideoUrl?: string | null;
  externalTourUrl?: string | null;
  description: string;
}

export interface ApartmentFloorDTO {
  id: string;
  propertyId: string;
  floorNumber: number;
  label: string;
  floorBandCoordsJson: FloorBandCoordsDTO;
  exteriorBandCoordsJson: FloorBandCoordsDTO;
  floorPlanImageUrl: string;
  status: AvailabilityStatus;
  rooms: UnitRoomDTO[];
}

export interface LandGalleryImageDTO {
  id: string;
  url: string;
  caption: string;
}

export interface LandPlotItemDTO {
  id: string;
  propertyId: string;
  plotNumber: string;
  label: string;
  dimensions: string;
  areaSqFt: number;
  pricePerSqFt: number;
  totalPrice: number;
  facing: string;
  status: AvailabilityStatus;
  targetImageUrl: string;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  scrollTourMediaUrl: string;
  scrollTourVideoUrl?: string | null;
  description: string;
}

export interface HotspotDTO {
  id: string;
  propertyId: string;
  targetType: HotspotTargetType;
  label: string;
  floorOrPlotNum: string;
  dimensions: string;
  areaSqFt: number;
  price: number;
  facing: string;
  status: AvailabilityStatus;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  imageUrl: string;
  videoUrl?: string | null;
  description: string;
}

export interface MediaAssetDTO {
  id: string;
  propertyId: string;
  assetType: MediaAssetType;
  fileUrl: string;
  mimeType: string;
  createdAt: string;
}

export interface PropertyDTO {
  id: string;
  type: PropertyType;
  title: string;
  slug: string;
  tagline: string;
  location: string;
  city: string;
  price: number;
  pricePerSqFt: number;
  dimensions: string;
  areaSqFt: number;
  bhk?: number | null;
  facing: string;
  reraNumber?: string | null;
  possession?: string | null;
  description: string;
  baseMapUrl: string;
  heroMediaUrl: string;
  exteriorImageUrl: string;
  apartmentCutawayImageUrl: string;
  landScrollVideoUrl?: string | null;
  landOverheadImageUrl: string;
  landGalleryImages: LandGalleryImageDTO[];
  heroVideoUrl?: string | null;
  brochureUrl?: string | null;
  interactiveTourEnabled: boolean;
  interactiveTourType: InteractiveTourType;
  interactiveTourUrl?: string | null;
  isPublished: boolean;
  status: AvailabilityStatus;
  featured: boolean;
  amenities: string[];
  landmarks: LandmarkDTO[];
  floors: ApartmentFloorDTO[];
  landPlots: LandPlotItemDTO[];
  hotspots: HotspotDTO[];
  mediaAssets: MediaAssetDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface InquiryDTO {
  id: string;
  name: string;
  phone: string;
  email: string;
  interestType: string;
  propertyId?: string | null;
  propertyTitle?: string | null;
  selectedRef?: string | null;
  message: string;
  status: InquiryStatus;
  adminNotes?: string | null;
  createdAt: string;
}

export interface ContactFaqItemDTO {
  id: string;
  question: string;
  answer: string;
}

export interface ContactInterestOptionDTO {
  value: string;
  label: string;
}

export interface ContactPageContentDTO {
  heroTitle: string;
  heroSubtitle: string;
  heroBannerImageUrl: string;
  showAgencyStory: boolean;
  storyHeading: string;
  storyBody: string;
  supportIntroHeading: string;
  supportIntroBody: string;
  showMap: boolean;
  mapLatitude: number;
  mapLongitude: number;
  mapPinLabel: string;
  mapEmbedUrl: string;
  showFaq: boolean;
  faqHeading: string;
  faqSubheading: string;
  faqs: ContactFaqItemDTO[];
  formHeading: string;
  formSubheading: string;
  formCtaLabel: string;
  interestOptions: ContactInterestOptionDTO[];
  showWorkingHours: boolean;
  showWhatsappButton: boolean;
}

export interface SiteSettingsDTO {
  id: string;
  companyName: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  supportEmail: string;
  salesHotline: string;
  officeAddress: string;
  workingHours: string;
  socialLinksJson: SocialLinksDTO;
  bannerEnabled: boolean;
  bannerText: string;
  bannerLink: string;
  heroBannerEnabled: boolean;
  heroBannerMediaUrl: string;
  heroBannerMobileUrl: string;
  heroBannerTitle: string;
  heroBannerSubtitle: string;
  heroBannerCtaText: string;
  heroBannerCtaLink: string;
  statProjects: string;
  statPlotsSold: string;
  statHappyClients: string;
  contactPageContent: ContactPageContentDTO;
  updatedAt: string;
}
