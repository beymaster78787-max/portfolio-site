import {
  PropertyDTO,
  HotspotDTO,
  ApartmentFloorDTO,
  UnitRoomDTO,
  LandPlotItemDTO,
  LandGalleryImageDTO,
  InquiryDTO,
  SiteSettingsDTO,
  ContactPageContentDTO,
  AvailabilityStatus,
} from "./types";
import { hashPassword } from "./security";

export const CANVA_DESIGN_URL = "https://canva.link/53evf3m42sf6wmv";

export const MEDIA_PATHS = {
  heroApartment: "/media/hero-apartment.jpg",
  apartmentCutaway: "/media/apartment-cutaway.jpg",
  crestExterior: "/media/aurelia-crest-exterior.jpg",
  skyPool: "/media/sky-pool-lounge.jpg",
  floorPlan: "/media/apartment-floorplan.jpg",
  living: "/media/room-living.jpg",
  kitchen: "/media/room-kitchen.jpg",
  bedroom: "/media/room-bedroom.jpg",
  balcony: "/media/room-balcony.jpg",
  landMasterplan: "/media/land-masterplan.jpg",
  plotGround: "/media/plot-ground.jpg",
  brochurePdf: "/media/aurelia-brochure.pdf",
  showcaseVideo: "/media/aurelia-showcase.mp4",
};

export function buildDefaultApartmentFloors(
  propertyId: string,
  basePrice: number
): ApartmentFloorDTO[] {
  // Precisely aligned across the 5 visible transparent cutaway stories
  const floorDefs: Array<{
    num: number;
    label: string;
    top: number;
    height: number;
    status: AvailabilityStatus;
    unitPrefix: string;
  }> = [
    { num: 5, label: "Floor 5 — Penthouse Crown Level", top: 11, height: 14, status: "reserved", unitPrefix: "501" },
    { num: 4, label: "Floor 4 — Sky Corner Residences", top: 26, height: 14, status: "available", unitPrefix: "401" },
    { num: 3, label: "Floor 3 — Botanical Terrace Level", top: 41, height: 14, status: "available", unitPrefix: "301" },
    { num: 2, label: "Floor 2 — Park View Residences", top: 56, height: 14, status: "available", unitPrefix: "201" },
    { num: 1, label: "Floor 1 — Garden Podium Residences", top: 71, height: 14, status: "sold", unitPrefix: "101" },
  ];

  return floorDefs.map((f) => {
    const floorId = `${propertyId}-fl-${f.num}`;
    const floorPrice = basePrice + (f.num - 1) * 450000;
    const bandCoords = {
      topPercent: f.top,
      heightPercent: f.height,
      leftPercent: 10,
      widthPercent: 80,
    };

    const rooms: UnitRoomDTO[] = [
      {
        id: `${floorId}-rm-living`,
        floorId,
        propertyId,
        unitNumber: `Flat ${f.unitPrefix}`,
        roomName: "Living Room",
        dimensions: "18' × 14'",
        areaSqFt: 252,
        price: floorPrice,
        facing: "East",
        status: f.status === "sold" ? "sold" : "available",
        xPercent: 34,
        yPercent: 48,
        widthPercent: 18,
        heightPercent: 20,
        roomHotspotCoordsJson: { xPercent: 34, yPercent: 48, widthPercent: 18, heightPercent: 20 },
        scrollTourMediaUrl: MEDIA_PATHS.living,
        roomScrollVideoUrl: MEDIA_PATHS.showcaseVideo,
        scrollTourVideoUrl: MEDIA_PATHS.showcaseVideo,
        externalTourUrl: "",
        description:
          "Expansive double-aspect living room with floor-to-ceiling acoustic low-E glass, light oak hardwood flooring, and morning garden light.",
      },
      {
        id: `${floorId}-rm-kitchen`,
        floorId,
        propertyId,
        unitNumber: `Flat ${f.unitPrefix}`,
        roomName: "Kitchen",
        dimensions: "12' × 10'",
        areaSqFt: 120,
        price: floorPrice,
        facing: "East",
        status: f.status === "sold" ? "sold" : "available",
        xPercent: 18,
        yPercent: 22,
        widthPercent: 15,
        heightPercent: 18,
        roomHotspotCoordsJson: { xPercent: 18, yPercent: 22, widthPercent: 15, heightPercent: 18 },
        scrollTourMediaUrl: MEDIA_PATHS.kitchen,
        roomScrollVideoUrl: MEDIA_PATHS.showcaseVideo,
        scrollTourVideoUrl: MEDIA_PATHS.showcaseVideo,
        externalTourUrl: "",
        description:
          "White quartz waterfall island, matte warm timber cabinetry, brushed brass fixtures, and integrated European appliances.",
      },
      {
        id: `${floorId}-rm-master`,
        floorId,
        propertyId,
        unitNumber: `Flat ${f.unitPrefix}`,
        roomName: "Master Bedroom",
        dimensions: "15' × 13'",
        areaSqFt: 195,
        price: floorPrice,
        facing: "North-East",
        status: f.status,
        xPercent: 68,
        yPercent: 24,
        widthPercent: 18,
        heightPercent: 20,
        roomHotspotCoordsJson: { xPercent: 68, yPercent: 24, widthPercent: 18, heightPercent: 20 },
        scrollTourMediaUrl: MEDIA_PATHS.bedroom,
        roomScrollVideoUrl: MEDIA_PATHS.showcaseVideo,
        scrollTourVideoUrl: MEDIA_PATHS.showcaseVideo,
        externalTourUrl: "",
        description:
          "Corner master suite featuring fluted timber headboard paneling, walk-in wardrobe alcove, and sheer daylight curtains.",
      },
      {
        id: `${floorId}-rm-balcony`,
        floorId,
        propertyId,
        unitNumber: `Flat ${f.unitPrefix}`,
        roomName: "Balcony",
        dimensions: "16' × 6'",
        areaSqFt: 96,
        price: floorPrice,
        facing: "East",
        status: f.status === "sold" ? "sold" : "available",
        xPercent: 48,
        yPercent: 80,
        widthPercent: 26,
        heightPercent: 12,
        roomHotspotCoordsJson: { xPercent: 48, yPercent: 80, widthPercent: 26, heightPercent: 12 },
        scrollTourMediaUrl: MEDIA_PATHS.balcony,
        roomScrollVideoUrl: MEDIA_PATHS.showcaseVideo,
        scrollTourVideoUrl: MEDIA_PATHS.showcaseVideo,
        externalTourUrl: "",
        description:
          "Cantilevered outdoor deck with frameless laminated glass balustrades, lounge seating, and panoramic tree-canopy views.",
      },
    ];

    return {
      id: floorId,
      propertyId,
      floorNumber: f.num,
      label: f.label,
      floorBandCoordsJson: bandCoords,
      exteriorBandCoordsJson: bandCoords,
      floorPlanImageUrl: MEDIA_PATHS.floorPlan,
      status: f.status,
      rooms,
    };
  });
}

export function buildDefaultLandGallery(propertyId: string): LandGalleryImageDTO[] {
  return [
    {
      id: `${propertyId}-img-master`,
      url: MEDIA_PATHS.landMasterplan,
      caption: "Aerial Master Layout — Select Any Plot Directly on Image",
    },
    {
      id: `${propertyId}-img-ground`,
      url: MEDIA_PATHS.plotGround,
      caption: "Corner & Avenue Frontage — Select Parcels Directly on Photo",
    },
  ];
}

export function buildDefaultLandPlots(
  propertyId: string,
  ratePerSqFt: number,
  prefix: string
): LandPlotItemDTO[] {
  const specs = [
    { num: `${prefix}-01`, img: MEDIA_PATHS.landMasterplan, x: 13, y: 20, w: 11, h: 15, dims: "40' × 60'", area: 2400, facing: "East", status: "available" as const },
    { num: `${prefix}-02`, img: MEDIA_PATHS.landMasterplan, x: 27, y: 20, w: 11, h: 15, dims: "35' × 60'", area: 2100, facing: "East", status: "available" as const },
    { num: `${prefix}-03`, img: MEDIA_PATHS.landMasterplan, x: 41, y: 20, w: 11, h: 15, dims: "35' × 60'", area: 2100, facing: "East", status: "reserved" as const },
    { num: `${prefix}-04`, img: MEDIA_PATHS.landMasterplan, x: 60, y: 20, w: 11, h: 15, dims: "40' × 60'", area: 2400, facing: "North", status: "available" as const },
    { num: `${prefix}-05`, img: MEDIA_PATHS.landMasterplan, x: 74, y: 20, w: 11, h: 15, dims: "40' × 60'", area: 2400, facing: "North-East", status: "sold" as const },
    { num: `${prefix}-06`, img: MEDIA_PATHS.landMasterplan, x: 13, y: 58, w: 11, h: 15, dims: "30' × 50'", area: 1500, facing: "West", status: "available" as const },
    { num: `${prefix}-07`, img: MEDIA_PATHS.landMasterplan, x: 27, y: 58, w: 11, h: 15, dims: "30' × 50'", area: 1500, facing: "West", status: "sold" as const },
    { num: `${prefix}-08`, img: MEDIA_PATHS.landMasterplan, x: 41, y: 58, w: 11, h: 15, dims: "35' × 50'", area: 1750, facing: "East", status: "available" as const },
    { num: `${prefix}-09`, img: MEDIA_PATHS.plotGround, x: 18, y: 46, w: 26, h: 25, dims: "40' × 50'", area: 2000, facing: "East", status: "reserved" as const },
    { num: `${prefix}-10`, img: MEDIA_PATHS.plotGround, x: 52, y: 44, w: 29, h: 27, dims: "44' × 50'", area: 2200, facing: "North-East", status: "available" as const },
  ];

  return specs.map((s, idx) => ({
    id: `${propertyId}-lp-${idx + 1}`,
    propertyId,
    plotNumber: s.num,
    label: `Plot ${s.num}`,
    dimensions: s.dims,
    areaSqFt: s.area,
    pricePerSqFt: ratePerSqFt,
    totalPrice: s.area * ratePerSqFt,
    facing: s.facing,
    status: s.status,
    targetImageUrl: s.img,
    xPercent: s.x,
    yPercent: s.y,
    widthPercent: s.w,
    heightPercent: s.h,
    scrollTourMediaUrl: MEDIA_PATHS.plotGround,
    scrollTourVideoUrl: MEDIA_PATHS.showcaseVideo,
    description: `${s.dims} (${s.area} sq.ft.) RERA-registered freehold plot facing ${s.facing} with stone boundary markers, underground utilities, and 40-ft concrete avenue frontage.`,
  }));
}

export function buildDefaultApartmentHotspots(
  propertyId: string,
  basePrice: number
): HotspotDTO[] {
  const floor4 = buildDefaultApartmentFloors(propertyId, basePrice).find(
    (f) => f.floorNumber === 4
  )!;
  return floor4.rooms.map((r) => ({
    id: `${propertyId}-hs-${r.id.split("-").pop()}`,
    propertyId,
    targetType: "room",
    label: r.roomName,
    floorOrPlotNum: r.unitNumber,
    dimensions: r.dimensions,
    areaSqFt: r.areaSqFt,
    price: r.price,
    facing: r.facing,
    status: r.status,
    xPercent: r.xPercent,
    yPercent: r.yPercent,
    widthPercent: r.widthPercent,
    heightPercent: r.heightPercent,
    imageUrl: r.scrollTourMediaUrl,
    videoUrl: r.roomScrollVideoUrl || "",
    description: r.description,
  }));
}

export function buildDefaultLandHotspots(
  propertyId: string,
  ratePerSqFt: number,
  prefix: string
): HotspotDTO[] {
  return buildDefaultLandPlots(propertyId, ratePerSqFt, prefix).map((p) => ({
    id: `${propertyId}-hsp-${p.plotNumber}`,
    propertyId,
    targetType: "plot",
    label: p.label,
    floorOrPlotNum: p.plotNumber,
    dimensions: p.dimensions,
    areaSqFt: p.areaSqFt,
    price: p.totalPrice,
    facing: p.facing,
    status: p.status,
    xPercent: p.xPercent,
    yPercent: p.yPercent,
    widthPercent: p.widthPercent,
    heightPercent: p.heightPercent,
    imageUrl: p.scrollTourMediaUrl,
    videoUrl: p.scrollTourVideoUrl || "",
    description: p.description,
  }));
}

const now = new Date().toISOString();

export const INITIAL_PROPERTIES: PropertyDTO[] = [
  {
    id: "prop-horizon-residences",
    type: "apartment",
    title: "Horizon Residences",
    slug: "horizon-residences",
    tagline: "Luxury 3 & 4 BHK sky-apartments with full cutaway floor-to-room scroll tours",
    location: "Sarjapur Road",
    city: "Bengaluru",
    price: 16500000,
    pricePerSqFt: 9850,
    dimensions: "1,850 sq.ft. · 3 BHK",
    areaSqFt: 1850,
    bhk: 3,
    facing: "East",
    reraNumber: "PRM/KA/RERA/1251/446/PR/2026-001",
    possession: "Dec 2027",
    description:
      "Rising over Sarjapur Road's green canopy, Horizon Residences pairs architectural concrete and warm timber with floor-to-ceiling low-E glass. Launch our Interactive Cutaway Tour to select a floor directly on the transparent facade, step inside any room, and scroll through a cinematic video walkthrough.",
    baseMapUrl: MEDIA_PATHS.floorPlan,
    heroMediaUrl: MEDIA_PATHS.heroApartment,
    exteriorImageUrl: MEDIA_PATHS.apartmentCutaway,
    apartmentCutawayImageUrl: MEDIA_PATHS.apartmentCutaway,
    landScrollVideoUrl: null,
    landOverheadImageUrl: MEDIA_PATHS.landMasterplan,
    landGalleryImages: [],
    heroVideoUrl: "",
    brochureUrl: MEDIA_PATHS.brochurePdf,
    interactiveTourEnabled: true,
    interactiveTourType: "floor_to_room_3d_scroll",
    interactiveTourUrl: MEDIA_PATHS.showcaseVideo,
    isPublished: true,
    status: "available",
    featured: true,
    amenities: [
      "Twilight Rooftop Infinity Pool",
      "EV Fast-Charging Bays",
      "Private Sky Lounge",
      "Acoustic Double Glazing",
      "Biometric Concierge Foyer",
      "Executive Co-Working Pavilion",
    ],
    landmarks: [
      { label: "Outer Ring Road Tech Belt", distance: "2.4 km", category: "tech" },
      { label: "Greenwood International School", distance: "1.8 km", category: "school" },
      { label: "Manipal Multispeciality Hospital", distance: "3.2 km", category: "hospital" },
      { label: "Upcoming Metro Station", distance: "900 m", category: "transit" },
    ],
    floors: buildDefaultApartmentFloors("prop-horizon-residences", 16500000),
    landPlots: [],
    hotspots: buildDefaultApartmentHotspots("prop-horizon-residences", 16500000),
    mediaAssets: [
      {
        id: "asset-horizon-brochure",
        propertyId: "prop-horizon-residences",
        assetType: "brochure",
        fileUrl: MEDIA_PATHS.brochurePdf,
        mimeType: "application/pdf",
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "prop-aurelia-crest",
    type: "apartment",
    title: "Aurelia Crest Sky Villas",
    slug: "aurelia-crest-sky-villas",
    tagline: "Boutique travertine & timber 4 BHK corner sky-villas set in botanical gardens",
    location: "Whitefield East",
    city: "Bengaluru",
    price: 22800000,
    pricePerSqFt: 11200,
    dimensions: "2,240 sq.ft. · 4 BHK",
    areaSqFt: 2240,
    bhk: 4,
    facing: "North-East",
    reraNumber: "PRM/KA/RERA/1251/446/PR/2026-019",
    possession: "Jun 2028",
    description:
      "Wrapped in warm travertine stone, fluted timber soffits, and double-height glass terraces, Aurelia Crest features only four corner homes per floor with 10.5-foot clear ceiling heights and direct access to a private twilight infinity pool.",
    baseMapUrl: MEDIA_PATHS.floorPlan,
    heroMediaUrl: MEDIA_PATHS.crestExterior,
    exteriorImageUrl: MEDIA_PATHS.apartmentCutaway,
    apartmentCutawayImageUrl: MEDIA_PATHS.apartmentCutaway,
    landScrollVideoUrl: null,
    landOverheadImageUrl: MEDIA_PATHS.landMasterplan,
    landGalleryImages: [],
    heroVideoUrl: "",
    brochureUrl: MEDIA_PATHS.brochurePdf,
    interactiveTourEnabled: true,
    interactiveTourType: "floor_to_room_3d_scroll",
    interactiveTourUrl: MEDIA_PATHS.showcaseVideo,
    isPublished: true,
    status: "available",
    featured: true,
    amenities: [
      "Botanical Tropical Courtyard",
      "Twilight Infinity Pool Deck",
      "24×7 White-Glove Concierge",
      "Private Screening Room",
      "Solar Micro-Grid",
      "Pickleball & Tennis Pavilion",
    ],
    landmarks: [
      { label: "ITPL Main Gate", distance: "3.1 km", category: "tech" },
      { label: "Whitefield Metro Terminal", distance: "1.5 km", category: "transit" },
      { label: "Cloudnine Medical Centre", distance: "2.6 km", category: "hospital" },
      { label: "National Public School", distance: "2.0 km", category: "school" },
    ],
    floors: buildDefaultApartmentFloors("prop-aurelia-crest", 22800000),
    landPlots: [],
    hotspots: buildDefaultApartmentHotspots("prop-aurelia-crest", 22800000),
    mediaAssets: [
      {
        id: "asset-crest-brochure",
        propertyId: "prop-aurelia-crest",
        assetType: "brochure",
        fileUrl: MEDIA_PATHS.brochurePdf,
        mimeType: "application/pdf",
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "prop-veranda-meadows",
    type: "land",
    title: "Veranda Meadows",
    slug: "veranda-meadows-plots",
    tagline: "RERA-approved gated villa plots with scroll-flyover video to high-altitude map",
    location: "Devanahalli Airport Corridor",
    city: "Bengaluru",
    price: 7800000,
    pricePerSqFt: 5200,
    dimensions: "30' × 50' to 44' × 60'",
    areaSqFt: 1500,
    bhk: null,
    facing: "East",
    reraNumber: "PRM/KA/RERA/1250/303/PR/2026-042",
    possession: "Ready for Registration",
    description:
      "Spanning 14.5 gently contoured acres, Veranda Meadows is a ready-for-registration plotted enclave featuring paved concrete avenues, underground cabling, a 2.5-acre central park, and an architectural grand entry gate.",
    baseMapUrl: MEDIA_PATHS.landMasterplan,
    heroMediaUrl: MEDIA_PATHS.landMasterplan,
    exteriorImageUrl: MEDIA_PATHS.landMasterplan,
    apartmentCutawayImageUrl: MEDIA_PATHS.apartmentCutaway,
    landScrollVideoUrl: MEDIA_PATHS.showcaseVideo,
    landOverheadImageUrl: MEDIA_PATHS.landMasterplan,
    landGalleryImages: buildDefaultLandGallery("prop-veranda-meadows"),
    heroVideoUrl: "",
    brochureUrl: MEDIA_PATHS.brochurePdf,
    interactiveTourEnabled: true,
    interactiveTourType: "scroll_plot_selection",
    interactiveTourUrl: MEDIA_PATHS.showcaseVideo,
    isPublished: true,
    status: "available",
    featured: true,
    amenities: [
      "40 ft Concrete Main Avenue",
      "Underground Fiber & Power",
      "2.5 Acre Central Park",
      "24×7 Gated Security",
      "Stormwater Drainage Grid",
      "Jogging & Cycling Loop",
    ],
    landmarks: [
      { label: "NH-44 Airport Expressway", distance: "1.1 km", category: "road" },
      { label: "Kempegowda International Airport", distance: "14 km", category: "transit" },
      { label: "Stonehill International School", distance: "5.8 km", category: "school" },
      { label: "Aster CMI Hospital", distance: "18 km", category: "hospital" },
    ],
    floors: [],
    landPlots: buildDefaultLandPlots("prop-veranda-meadows", 5200, "P"),
    hotspots: buildDefaultLandHotspots("prop-veranda-meadows", 5200, "P"),
    mediaAssets: [
      {
        id: "asset-veranda-brochure",
        propertyId: "prop-veranda-meadows",
        assetType: "brochure",
        fileUrl: MEDIA_PATHS.brochurePdf,
        mimeType: "application/pdf",
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "prop-ridgeview-terraces",
    type: "land",
    title: "Ridgeview Terraces",
    slug: "ridgeview-terraces-plots",
    tagline: "Elevated freehold corner & avenue plots with manicured tree-lined streets",
    location: "Nandi Hills Foothills",
    city: "Bengaluru",
    price: 6300000,
    pricePerSqFt: 4200,
    dimensions: "30' × 50' to 40' × 60'",
    areaSqFt: 1500,
    bhk: null,
    facing: "North",
    reraNumber: "PRM/KA/RERA/1250/303/PR/2026-077",
    possession: "Ready to Build",
    description:
      "Set along a breezy plateau just 18 minutes from the expressway, Ridgeview Terraces offers limited corner and avenue-facing villa plots framed by stone boundary markers, native flowering avenue trees, solar street lighting, and a dedicated residents' pavilion.",
    baseMapUrl: MEDIA_PATHS.landMasterplan,
    heroMediaUrl: MEDIA_PATHS.plotGround,
    exteriorImageUrl: MEDIA_PATHS.landMasterplan,
    apartmentCutawayImageUrl: MEDIA_PATHS.apartmentCutaway,
    landScrollVideoUrl: MEDIA_PATHS.showcaseVideo,
    landOverheadImageUrl: MEDIA_PATHS.landMasterplan,
    landGalleryImages: buildDefaultLandGallery("prop-ridgeview-terraces"),
    heroVideoUrl: "",
    brochureUrl: MEDIA_PATHS.brochurePdf,
    interactiveTourEnabled: true,
    interactiveTourType: "scroll_plot_selection",
    interactiveTourUrl: MEDIA_PATHS.showcaseVideo,
    isPublished: true,
    status: "available",
    featured: true,
    amenities: [
      "Elevated View Corridors",
      "Flowering Avenue Plantations",
      "Solar Street Lighting",
      "Stone Boundary & Gatehouse",
      "Rainwater Recharge Pits",
      "Weekend Clubhouse Lounge",
    ],
    landmarks: [
      { label: "STRR Ring Highway", distance: "2.2 km", category: "road" },
      { label: "Nandi Valley Viewpoint", distance: "6.4 km", category: "transit" },
      { label: "Akash Medical College & Hospital", distance: "7.5 km", category: "hospital" },
      { label: "Canadian International School", distance: "11 km", category: "school" },
    ],
    floors: [],
    landPlots: buildDefaultLandPlots("prop-ridgeview-terraces", 4200, "R"),
    hotspots: buildDefaultLandHotspots("prop-ridgeview-terraces", 4200, "R"),
    mediaAssets: [],
    createdAt: now,
    updatedAt: now,
  },
];

export const INITIAL_INQUIRIES: InquiryDTO[] = [
  {
    id: "inq-1",
    name: "Ananya Deshmukh",
    phone: "+91 98450 11223",
    email: "ananya.d@example.com",
    interestType: "apartment",
    propertyId: "prop-horizon-residences",
    propertyTitle: "Horizon Residences",
    selectedRef: "Floor 4 — Master Bedroom (Flat 401)",
    message:
      "Explored Floor 4 and the Master Bedroom scroll video tour. Would like to schedule an evening site visit.",
    status: "follow_up",
    adminNotes: "Confirmed 4:30 PM tour with senior advisor.",
    createdAt: now,
  },
  {
    id: "inq-2",
    name: "Rohan Kulkarni",
    phone: "+91 99001 44556",
    email: "rohan.k@example.com",
    interestType: "land",
    propertyId: "prop-veranda-meadows",
    propertyTitle: "Veranda Meadows",
    selectedRef: "Plot P-04 (40' × 60' · North)",
    message:
      "Selected Plot P-04 from the overhead land view. Please share legal title dossier.",
    status: "new",
    adminNotes: "",
    createdAt: now,
  },
];

export const DEFAULT_CONTACT_PAGE_CONTENT: ContactPageContentDTO = {
  heroTitle: "Precision Architecture Meets Concierge Advisory.",
  heroSubtitle:
    "Connect directly with our RERA-certified legal desk, private site-visit coordinators, and architectural advisors for Apartments and Freehold Plotted Land.",
  heroBannerImageUrl: MEDIA_PATHS.heroApartment,
  showAgencyStory: true,
  storyHeading: "Our Architectural Philosophy & Title Governance",
  storyBody:
    "Aurelia Estates designs low-density residential towers and freehold plotted communities engineered for generational value. Every development undergoes independent 30-year legal title verification, RERA escrow governance, and transparent spatial disclosure — allowing buyers to inspect cutaway floor layouts and interactive parcel photographs before stepping on site.",
  supportIntroHeading: "Dedicated Help Desk & Site-Visit Concierge",
  supportIntroBody:
    "Whether you need RERA legal dossiers, home-loan sanction assistance, custom plot dimensions, or a private chauffeured site visit, our advisory desk handles every inquiry from first viewing through registration.",
  showMap: true,
  mapLatitude: 12.9279,
  mapLongitude: 77.681,
  mapPinLabel: "Aurelia Estates · Experience Studio & Help Desk",
  mapEmbedUrl: "",
  showFaq: true,
  faqHeading: "Frequently Asked Questions & Help Topics",
  faqSubheading:
    "Quick answers on RERA registration, plot reservations, home loans, and guided site visits.",
  faqs: [
    {
      id: "faq-1",
      question: "How do I reserve or hold a specific land plot or apartment unit?",
      answer:
        "Select any green (Available) plot directly on the property pictures or choose an apartment room in the interactive cutaway tour, then submit the pre-filled inquiry form. Our desk places a 48-hour priority advisory hold while arranging your site visit and legal dossier review.",
    },
    {
      id: "faq-2",
      question: "Are all apartments and land developments RERA registered?",
      answer:
        "Yes. Every apartment tower and plotted development is 100% RERA registered with verified 30-year legal title opinions, local planning approvals, and clear individual khata / parcel documentation.",
    },
    {
      id: "faq-3",
      question: "Can I book a private guided site visit on weekends?",
      answer:
        "Our Experience Studio and site advisory desks operate seven days a week. Submit your preferred date and time via the Help Desk form or message our WhatsApp concierge for same-day slot confirmation.",
    },
    {
      id: "faq-4",
      question: "Which banks provide home loan and plot loan approvals?",
      answer:
        "All projects are pre-approved by major public and private sector banks including SBI, HDFC, ICICI, and Axis Bank, with dedicated loan desk support from application to disbursement.",
    },
  ],
  formHeading: "Send a General or Help Desk Inquiry",
  formSubheading:
    "Logged straight to our PostgreSQL Help Desk inbox — an advisor will respond promptly.",
  formCtaLabel: "Send Message to Help Desk",
  interestOptions: [
    { value: "apartment", label: "Luxury Apartments & Sky Villas" },
    { value: "land", label: "Freehold Villa Land / Plots" },
    { value: "investment", label: "Portfolio & NRI Investment Advisory" },
  ],
  showWorkingHours: true,
  showWhatsappButton: true,
};

export const INITIAL_SETTINGS: SiteSettingsDTO = {
  id: "default",
  companyName: "Aurelia Estates",
  tagline: "Architectural Residences & Prime Plotted Land",
  phone: "+91 98765 43210",
  whatsapp: "919876543210",
  supportEmail: "concierge@aureliaestates.com",
  salesHotline: "+91 80 4123 9000",
  officeAddress: "Level 9, Horizon Tower, Outer Ring Road, Bengaluru 560103",
  workingHours: "Mon – Sun · 9:30 AM – 7:00 PM IST",
  socialLinksJson: {
    instagram: "https://instagram.com",
    linkedin: "https://linkedin.com",
    youtube: "https://youtube.com",
  },
  bannerEnabled: true,
  bannerText:
    "Festive Release: Private Guided Site Visits & Zero Floor-Rise Charges on Select Residences.",
  bannerLink: "/listings",
  heroBannerEnabled: true,
  heroBannerMediaUrl: MEDIA_PATHS.heroApartment,
  heroBannerMobileUrl: MEDIA_PATHS.crestExterior,
  heroBannerTitle: "Architectural Sky Residences & Freehold Plotted Estates",
  heroBannerSubtitle:
    "Step inside cutaway apartment floors with scroll-scrubbed room walkthroughs, or descend onto live high-altitude land layouts — 100% RERA verified.",
  heroBannerCtaText: "Search Properties",
  heroBannerCtaLink: "/listings",
  statProjects: "28+",
  statPlotsSold: "1,420+",
  statHappyClients: "3,800+",
  contactPageContent: DEFAULT_CONTACT_PAGE_CONTENT,
  updatedAt: now,
};

export interface AdminAccountRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: "admin" | "editor";
}

export function getInitialAdmin(): AdminAccountRecord {
  const email =
    process.env.ADMIN_BOOTSTRAP_EMAIL ||
    process.env.ADMIN_EMAIL ||
    "admin@aureliaestates.com";
  const password =
    process.env.ADMIN_BOOTSTRAP_PASSWORD ||
    process.env.ADMIN_PASSWORD ||
    "ChangeMe@2026!";
  return {
    id: "admin-default",
    email,
    name: "Executive Administrator",
    passwordHash: hashPassword(password),
    role: "admin",
  };
}
