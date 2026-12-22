import crypto from "crypto";
import { eq, desc, asc } from "drizzle-orm";
import { getDb } from "@/db";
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
} from "@/db/schema";
import {
  INITIAL_PROPERTIES,
  INITIAL_INQUIRIES,
  INITIAL_SETTINGS,
  DEFAULT_CONTACT_PAGE_CONTENT,
  getInitialAdmin,
  AdminAccountRecord,
  buildDefaultApartmentFloors,
  buildDefaultLandPlots,
  buildDefaultLandGallery,
  buildDefaultApartmentHotspots,
  buildDefaultLandHotspots,
} from "./seed-data";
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
  InquiryStatus,
  InteractiveTourType,
  FloorBandCoordsDTO,
  RoomHotspotCoordsDTO,
} from "./types";
import { slugify } from "./format";

interface MemoryStore {
  properties: PropertyDTO[];
  inquiries: InquiryDTO[];
  settings: SiteSettingsDTO;
  admins: AdminAccountRecord[];
}

function getMemoryStore(): MemoryStore {
  const g = globalThis as unknown as { __aureliaMemStoreV4?: MemoryStore };
  if (!g.__aureliaMemStoreV4) {
    g.__aureliaMemStoreV4 = {
      properties: structuredClone(INITIAL_PROPERTIES),
      inquiries: structuredClone(INITIAL_INQUIRIES),
      settings: structuredClone(INITIAL_SETTINGS),
      admins: [getInitialAdmin()],
    };
  }
  return g.__aureliaMemStoreV4;
}

async function hydratePropertiesFromPg(): Promise<PropertyDTO[] | null> {
  const db = getDb();
  if (!db) return null;
  try {
    const props = await db
      .select()
      .from(properties)
      .orderBy(desc(properties.createdAt));
    const allFloors = await db
      .select()
      .from(apartmentFloors)
      .orderBy(desc(apartmentFloors.floorNumber));
    const allRooms = await db
      .select()
      .from(unitsAndRooms)
      .orderBy(asc(unitsAndRooms.unitNumber), asc(unitsAndRooms.roomName));
    const allPlots = await db
      .select()
      .from(landPlots)
      .orderBy(asc(landPlots.plotNumber));
    const allHotspots = await db
      .select()
      .from(hotspots)
      .orderBy(asc(hotspots.floorOrPlotNum), asc(hotspots.label));
    const allAssets = await db
      .select()
      .from(mediaAssets)
      .orderBy(desc(mediaAssets.createdAt));

    return props.map((p) => {
      const pFloors: ApartmentFloorDTO[] = allFloors
        .filter((f) => f.propertyId === p.id)
        .map((f) => ({
          ...f,
          floorBandCoordsJson:
            f.floorBandCoordsJson || f.exteriorBandCoordsJson,
          exteriorBandCoordsJson:
            f.exteriorBandCoordsJson || f.floorBandCoordsJson,
          rooms: allRooms
            .filter((r) => r.floorId === f.id)
            .map((rm) => ({
              ...rm,
              roomHotspotCoordsJson: rm.roomHotspotCoordsJson || {
                xPercent: rm.xPercent,
                yPercent: rm.yPercent,
                widthPercent: rm.widthPercent,
                heightPercent: rm.heightPercent,
              },
              roomScrollVideoUrl:
                rm.roomScrollVideoUrl ?? rm.scrollTourVideoUrl,
              scrollTourVideoUrl:
                rm.scrollTourVideoUrl ?? rm.roomScrollVideoUrl,
            })),
        }));

      const overheadImg = p.landOverheadImageUrl || p.baseMapUrl;
      const pPlots: LandPlotItemDTO[] = allPlots
        .filter((lp) => lp.propertyId === p.id)
        .map((lp) => ({
          ...lp,
          targetImageUrl: lp.targetImageUrl || overheadImg,
        }));

      const rawLandGallery = Array.isArray(p.landGalleryImages)
        ? p.landGalleryImages
        : [];
      const effectiveLandGallery: LandGalleryImageDTO[] =
        p.type === "land" && rawLandGallery.length === 0
          ? [
              {
                id: `${p.id}-img-overhead`,
                url: overheadImg,
                caption: "Master Land Layout — Click Any Plot on Picture",
              },
            ]
          : rawLandGallery;

      return {
        id: p.id,
        type: p.type,
        title: p.title,
        slug: p.slug,
        tagline: p.tagline,
        location: p.location,
        city: p.city,
        price: p.price,
        pricePerSqFt: p.pricePerSqFt,
        dimensions: p.dimensions,
        areaSqFt: p.areaSqFt,
        bhk: p.bhk,
        facing: p.facing,
        reraNumber: p.reraNumber,
        possession: p.possession,
        description: p.description,
        baseMapUrl: p.baseMapUrl,
        heroMediaUrl: p.heroMediaUrl,
        exteriorImageUrl:
          p.apartmentCutawayImageUrl || p.exteriorImageUrl || p.heroMediaUrl,
        apartmentCutawayImageUrl:
          p.apartmentCutawayImageUrl || p.exteriorImageUrl || p.heroMediaUrl,
        landScrollVideoUrl: p.landScrollVideoUrl,
        landOverheadImageUrl: overheadImg,
        landGalleryImages: effectiveLandGallery,
        heroVideoUrl: p.heroVideoUrl,
        brochureUrl: p.brochureUrl,
        interactiveTourEnabled: p.interactiveTourEnabled,
        interactiveTourType: p.interactiveTourType,
        interactiveTourUrl: p.interactiveTourUrl,
        isPublished: p.isPublished,
        status: p.status,
        featured: p.featured,
        amenities: p.amenities ?? [],
        landmarks: p.landmarks ?? [],
        floors: pFloors,
        landPlots: pPlots,
        hotspots: allHotspots.filter((h) => h.propertyId === p.id),
        mediaAssets: allAssets
          .filter((a) => a.propertyId === p.id)
          .map((a) => ({
            ...a,
            createdAt: a.createdAt.toISOString(),
          })),
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      };
    });
  } catch {
    return null;
  }
}

export async function listProperties(options?: {
  includeDrafts?: boolean;
}): Promise<PropertyDTO[]> {
  const pgData = await hydratePropertiesFromPg();
  const source =
    pgData && pgData.length > 0 ? pgData : getMemoryStore().properties;
  if (options?.includeDrafts) return source;
  return source.filter((p) => p.isPublished);
}

export async function getPropertyBySlug(
  slug: string,
  options?: { includeDrafts?: boolean }
): Promise<PropertyDTO | null> {
  const all = await listProperties({
    includeDrafts: options?.includeDrafts ?? false,
  });
  return all.find((p) => p.slug === slug || p.id === slug) ?? null;
}

export async function createProperty(input: {
  type: "apartment" | "land";
  title: string;
  slug?: string;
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
  exteriorImageUrl?: string;
  apartmentCutawayImageUrl?: string;
  landScrollVideoUrl?: string | null;
  landOverheadImageUrl?: string;
  landGalleryImages?: LandGalleryImageDTO[];
  heroVideoUrl?: string | null;
  brochureUrl?: string | null;
  interactiveTourEnabled?: boolean;
  interactiveTourType?: InteractiveTourType;
  interactiveTourUrl?: string | null;
  isPublished?: boolean;
  status: AvailabilityStatus;
  featured: boolean;
  amenities: string[];
}): Promise<PropertyDTO> {
  const id = `prop-${crypto.randomUUID().slice(0, 8)}`;
  const customSlug = input.slug ? slugify(input.slug) : "";
  const baseSlug = customSlug || slugify(input.title) || id;
  const slug = customSlug || `${baseSlug}-${id.slice(-4)}`;
  const now = new Date().toISOString();

  const tourType: InteractiveTourType =
    input.interactiveTourType ??
    (input.type === "land"
      ? "scroll_plot_selection"
      : "floor_to_room_3d_scroll");

  const rate =
    input.pricePerSqFt ||
    Math.round(input.price / Math.max(input.areaSqFt, 1));
  const prefix = input.title.slice(0, 1).toUpperCase() || "P";

  const generatedFloors =
    input.type === "apartment"
      ? buildDefaultApartmentFloors(id, input.price)
      : [];
  const generatedPlots =
    input.type === "land" ? buildDefaultLandPlots(id, rate, prefix) : [];
  const generatedHotspots =
    input.type === "apartment"
      ? buildDefaultApartmentHotspots(id, input.price)
      : buildDefaultLandHotspots(id, rate, prefix);

  const cutawayUrl =
    input.apartmentCutawayImageUrl ||
    input.exteriorImageUrl ||
    "/media/apartment-cutaway.jpg";
  const overheadUrl =
    input.landOverheadImageUrl || input.baseMapUrl || "/media/land-masterplan.jpg";
  const galleryImages: LandGalleryImageDTO[] =
    input.type === "land"
      ? input.landGalleryImages && input.landGalleryImages.length > 0
        ? input.landGalleryImages
        : [
            {
              id: `${id}-img-overhead`,
              url: overheadUrl,
              caption: "Master Land Layout — Select Any Plot on Image",
            },
            ...buildDefaultLandGallery(id).filter((g) => g.url !== overheadUrl),
          ]
      : [];

  const newProp: PropertyDTO = {
    id,
    type: input.type,
    title: input.title,
    slug,
    tagline: input.tagline,
    location: input.location,
    city: input.city,
    price: input.price,
    pricePerSqFt: rate,
    dimensions: input.dimensions,
    areaSqFt: input.areaSqFt,
    bhk: input.bhk ?? null,
    facing: input.facing,
    reraNumber: input.reraNumber ?? null,
    possession: input.possession ?? "Ready Soon",
    description: input.description,
    baseMapUrl: input.type === "land" ? overheadUrl : input.baseMapUrl,
    heroMediaUrl: input.heroMediaUrl,
    exteriorImageUrl: cutawayUrl,
    apartmentCutawayImageUrl: cutawayUrl,
    landScrollVideoUrl:
      input.landScrollVideoUrl ??
      (input.type === "land" ? "/media/aurelia-showcase.mp4" : null),
    landOverheadImageUrl: overheadUrl,
    landGalleryImages: galleryImages,
    heroVideoUrl: input.heroVideoUrl ?? null,
    brochureUrl: input.brochureUrl ?? null,
    interactiveTourEnabled: input.interactiveTourEnabled ?? true,
    interactiveTourType: tourType,
    interactiveTourUrl: input.interactiveTourUrl ?? null,
    isPublished: input.isPublished ?? true,
    status: input.status,
    featured: input.featured,
    amenities: input.amenities,
    landmarks: [
      { label: "Expressway Access", distance: "1.8 km", category: "road" },
      { label: "International School", distance: "2.5 km", category: "school" },
      { label: "Multispeciality Hospital", distance: "3.4 km", category: "hospital" },
    ],
    floors: generatedFloors,
    landPlots: generatedPlots,
    hotspots: generatedHotspots,
    mediaAssets: [],
    createdAt: now,
    updatedAt: now,
  };

  const db = getDb();
  if (db) {
    try {
      await db.insert(properties).values({
        id: newProp.id,
        type: newProp.type,
        title: newProp.title,
        slug: newProp.slug,
        tagline: newProp.tagline,
        location: newProp.location,
        city: newProp.city,
        price: newProp.price,
        pricePerSqFt: newProp.pricePerSqFt,
        dimensions: newProp.dimensions,
        areaSqFt: newProp.areaSqFt,
        bhk: newProp.bhk,
        facing: newProp.facing,
        reraNumber: newProp.reraNumber,
        possession: newProp.possession,
        description: newProp.description,
        baseMapUrl: newProp.baseMapUrl,
        heroMediaUrl: newProp.heroMediaUrl,
        exteriorImageUrl: newProp.exteriorImageUrl,
        apartmentCutawayImageUrl: newProp.apartmentCutawayImageUrl,
        landScrollVideoUrl: newProp.landScrollVideoUrl,
        landOverheadImageUrl: newProp.landOverheadImageUrl,
        landGalleryImages: newProp.landGalleryImages,
        heroVideoUrl: newProp.heroVideoUrl,
        brochureUrl: newProp.brochureUrl,
        interactiveTourEnabled: newProp.interactiveTourEnabled,
        interactiveTourType: newProp.interactiveTourType,
        interactiveTourUrl: newProp.interactiveTourUrl,
        isPublished: newProp.isPublished,
        status: newProp.status,
        featured: newProp.featured,
        amenities: newProp.amenities,
        landmarks: newProp.landmarks,
      });

      for (const fl of generatedFloors) {
        await db.insert(apartmentFloors).values({
          id: fl.id,
          propertyId: newProp.id,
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

      for (const lp of generatedPlots) {
        await db.insert(landPlots).values({
          ...lp,
          targetImageUrl: lp.targetImageUrl || overheadUrl,
          scrollTourVideoUrl: lp.scrollTourVideoUrl ?? null,
        });
      }

      for (const hs of generatedHotspots) {
        await db.insert(hotspots).values({
          ...hs,
          videoUrl: hs.videoUrl ?? null,
        });
      }
      return newProp;
    } catch {
      // fall back cleanly to memory store
    }
  }

  getMemoryStore().properties.unshift(newProp);
  return newProp;
}

export async function updatePropertyFields(
  id: string,
  patch: Partial<{
    status: AvailabilityStatus;
    slug: string;
    baseMapUrl: string;
    heroMediaUrl: string;
    exteriorImageUrl: string;
    apartmentCutawayImageUrl: string;
    landScrollVideoUrl: string | null;
    landOverheadImageUrl: string;
    landGalleryImages: LandGalleryImageDTO[];
    heroVideoUrl: string | null;
    brochureUrl: string | null;
    interactiveTourEnabled: boolean;
    interactiveTourType: InteractiveTourType;
    interactiveTourUrl: string | null;
    isPublished: boolean;
    featured: boolean;
    title: string;
    tagline: string;
    location: string;
    city: string;
    price: number;
    pricePerSqFt: number;
    areaSqFt: number;
    bhk: number | null;
    dimensions: string;
    facing: string;
    reraNumber: string | null;
    possession: string | null;
    description: string;
    amenities: string[];
  }>
): Promise<boolean> {
  const normalizedPatch = {
    ...patch,
    ...(patch.slug ? { slug: slugify(patch.slug) } : {}),
    ...(patch.apartmentCutawayImageUrl
      ? { exteriorImageUrl: patch.apartmentCutawayImageUrl }
      : {}),
    ...(patch.landOverheadImageUrl
      ? { baseMapUrl: patch.landOverheadImageUrl }
      : {}),
  };

  const db = getDb();
  if (db) {
    try {
      await db
        .update(properties)
        .set({ ...normalizedPatch, updatedAt: new Date() })
        .where(eq(properties.id, id));
    } catch {
      // fallback
    }
  }
  const mem = getMemoryStore();
  const target = mem.properties.find((p) => p.id === id);
  if (target) {
    Object.assign(target, normalizedPatch, {
      updatedAt: new Date().toISOString(),
    });
  }
  return true;
}

export async function deleteProperty(id: string): Promise<boolean> {
  const db = getDb();
  if (db) {
    try {
      await db.delete(properties).where(eq(properties.id, id));
    } catch {
      // fallback
    }
  }
  const mem = getMemoryStore();
  const prev = mem.properties.length;
  mem.properties = mem.properties.filter((p) => p.id !== id);
  return mem.properties.length < prev;
}

// --- Apartment Floors CRUD ---
export async function createApartmentFloor(input: {
  propertyId: string;
  floorNumber: number;
  label: string;
  floorBandCoordsJson?: FloorBandCoordsDTO;
  exteriorBandCoordsJson: FloorBandCoordsDTO;
  floorPlanImageUrl: string;
  status: AvailabilityStatus;
}): Promise<ApartmentFloorDTO> {
  const band = input.floorBandCoordsJson || input.exteriorBandCoordsJson;
  const created: ApartmentFloorDTO = {
    id: `fl-${crypto.randomUUID().slice(0, 8)}`,
    propertyId: input.propertyId,
    floorNumber: input.floorNumber,
    label: input.label,
    floorBandCoordsJson: band,
    exteriorBandCoordsJson: band,
    floorPlanImageUrl: input.floorPlanImageUrl,
    status: input.status,
    rooms: [],
  };
  const db = getDb();
  if (db) {
    try {
      await db.insert(apartmentFloors).values({
        id: created.id,
        propertyId: created.propertyId,
        floorNumber: created.floorNumber,
        label: created.label,
        floorBandCoordsJson: band,
        exteriorBandCoordsJson: band,
        floorPlanImageUrl: created.floorPlanImageUrl,
        status: created.status,
      });
      return created;
    } catch {
      // fallback
    }
  }
  const prop = getMemoryStore().properties.find(
    (p) => p.id === input.propertyId
  );
  if (prop) prop.floors.unshift(created);
  return created;
}

export async function updateApartmentFloor(
  id: string,
  patch: Partial<Omit<ApartmentFloorDTO, "id" | "propertyId" | "rooms">>
): Promise<boolean> {
  const band = patch.floorBandCoordsJson || patch.exteriorBandCoordsJson;
  const syncedPatch = {
    ...patch,
    ...(band
      ? { floorBandCoordsJson: band, exteriorBandCoordsJson: band }
      : {}),
  };

  const db = getDb();
  if (db) {
    try {
      await db
        .update(apartmentFloors)
        .set(syncedPatch)
        .where(eq(apartmentFloors.id, id));
    } catch {
      // fallback
    }
  }
  for (const p of getMemoryStore().properties) {
    const fl = p.floors.find((f) => f.id === id);
    if (fl) {
      Object.assign(fl, syncedPatch);
      return true;
    }
  }
  return true;
}

export async function deleteApartmentFloor(id: string): Promise<boolean> {
  const db = getDb();
  if (db) {
    try {
      await db.delete(apartmentFloors).where(eq(apartmentFloors.id, id));
    } catch {
      // fallback
    }
  }
  for (const p of getMemoryStore().properties) {
    p.floors = p.floors.filter((f) => f.id !== id);
  }
  return true;
}

// --- Units & Rooms CRUD ---
export async function createUnitRoom(input: {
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
  roomHotspotCoordsJson?: RoomHotspotCoordsDTO;
  scrollTourMediaUrl: string;
  roomScrollVideoUrl?: string | null;
  scrollTourVideoUrl?: string | null;
  externalTourUrl?: string | null;
  description: string;
}): Promise<UnitRoomDTO> {
  const coords = input.roomHotspotCoordsJson || {
    xPercent: input.xPercent,
    yPercent: input.yPercent,
    widthPercent: input.widthPercent,
    heightPercent: input.heightPercent,
  };
  const vid = input.roomScrollVideoUrl ?? input.scrollTourVideoUrl ?? null;

  const created: UnitRoomDTO = {
    id: `rm-${crypto.randomUUID().slice(0, 8)}`,
    floorId: input.floorId,
    propertyId: input.propertyId,
    unitNumber: input.unitNumber,
    roomName: input.roomName,
    dimensions: input.dimensions,
    areaSqFt: input.areaSqFt,
    price: input.price,
    facing: input.facing,
    status: input.status,
    xPercent: coords.xPercent,
    yPercent: coords.yPercent,
    widthPercent: coords.widthPercent,
    heightPercent: coords.heightPercent,
    roomHotspotCoordsJson: coords,
    scrollTourMediaUrl: input.scrollTourMediaUrl,
    roomScrollVideoUrl: vid,
    scrollTourVideoUrl: vid,
    externalTourUrl: input.externalTourUrl ?? null,
    description: input.description,
  };

  const db = getDb();
  if (db) {
    try {
      await db.insert(unitsAndRooms).values({
        ...created,
        roomScrollVideoUrl: vid,
        scrollTourVideoUrl: vid,
        externalTourUrl: created.externalTourUrl ?? null,
      });
      return created;
    } catch {
      // fallback
    }
  }
  for (const p of getMemoryStore().properties) {
    const fl = p.floors.find((f) => f.id === input.floorId);
    if (fl) fl.rooms.push(created);
  }
  return created;
}

export async function updateUnitRoom(
  id: string,
  patch: Partial<Omit<UnitRoomDTO, "id" | "floorId" | "propertyId">>
): Promise<boolean> {
  const syncedPatch: Record<string, unknown> = { ...patch };
  if (
    patch.xPercent !== undefined ||
    patch.yPercent !== undefined ||
    patch.widthPercent !== undefined ||
    patch.heightPercent !== undefined
  ) {
    syncedPatch.roomHotspotCoordsJson = {
      xPercent: patch.xPercent ?? 50,
      yPercent: patch.yPercent ?? 50,
      widthPercent: patch.widthPercent ?? 14,
      heightPercent: patch.heightPercent ?? 14,
    };
  }
  if (patch.roomScrollVideoUrl !== undefined) {
    syncedPatch.scrollTourVideoUrl = patch.roomScrollVideoUrl;
  } else if (patch.scrollTourVideoUrl !== undefined) {
    syncedPatch.roomScrollVideoUrl = patch.scrollTourVideoUrl;
  }

  const db = getDb();
  if (db) {
    try {
      await db
        .update(unitsAndRooms)
        .set(syncedPatch)
        .where(eq(unitsAndRooms.id, id));
    } catch {
      // fallback
    }
  }
  for (const p of getMemoryStore().properties) {
    for (const fl of p.floors) {
      const rm = fl.rooms.find((r) => r.id === id);
      if (rm) {
        Object.assign(rm, syncedPatch);
        return true;
      }
    }
  }
  return true;
}

export async function deleteUnitRoom(id: string): Promise<boolean> {
  const db = getDb();
  if (db) {
    try {
      await db.delete(unitsAndRooms).where(eq(unitsAndRooms.id, id));
    } catch {
      // fallback
    }
  }
  for (const p of getMemoryStore().properties) {
    for (const fl of p.floors) {
      fl.rooms = fl.rooms.filter((r) => r.id !== id);
    }
  }
  return true;
}

// --- Land Plots CRUD ---
export async function createLandPlot(
  input: Omit<LandPlotItemDTO, "id" | "targetImageUrl"> & {
    targetImageUrl?: string;
  }
): Promise<LandPlotItemDTO> {
  const created: LandPlotItemDTO = {
    id: `lp-${crypto.randomUUID().slice(0, 8)}`,
    ...input,
    targetImageUrl: input.targetImageUrl || "/media/land-masterplan.jpg",
  };
  const db = getDb();
  if (db) {
    try {
      await db.insert(landPlots).values({
        ...created,
        targetImageUrl: created.targetImageUrl,
        scrollTourVideoUrl: created.scrollTourVideoUrl ?? null,
      });
      return created;
    } catch {
      // fallback
    }
  }
  const prop = getMemoryStore().properties.find(
    (p) => p.id === input.propertyId
  );
  if (prop) prop.landPlots.push(created);
  return created;
}

export async function updateLandPlot(
  id: string,
  patch: Partial<Omit<LandPlotItemDTO, "id" | "propertyId">>
): Promise<boolean> {
  const db = getDb();
  if (db) {
    try {
      await db.update(landPlots).set(patch).where(eq(landPlots.id, id));
    } catch {
      // fallback
    }
  }
  for (const p of getMemoryStore().properties) {
    const lp = p.landPlots.find((pl) => pl.id === id);
    if (lp) {
      Object.assign(lp, patch);
      return true;
    }
  }
  return true;
}

export async function deleteLandPlot(id: string): Promise<boolean> {
  const db = getDb();
  if (db) {
    try {
      await db.delete(landPlots).where(eq(landPlots.id, id));
    } catch {
      // fallback
    }
  }
  for (const p of getMemoryStore().properties) {
    p.landPlots = p.landPlots.filter((pl) => pl.id !== id);
  }
  return true;
}

// --- Legacy Hotspots CRUD ---
export async function createHotspot(
  input: Omit<HotspotDTO, "id">
): Promise<HotspotDTO> {
  const created: HotspotDTO = {
    id: `hs-${crypto.randomUUID().slice(0, 8)}`,
    ...input,
  };
  const db = getDb();
  if (db) {
    try {
      await db.insert(hotspots).values({
        ...created,
        videoUrl: created.videoUrl ?? null,
      });
      return created;
    } catch {
      // fallback
    }
  }
  const prop = getMemoryStore().properties.find(
    (p) => p.id === input.propertyId
  );
  if (prop) prop.hotspots.push(created);
  return created;
}

export async function updateHotspot(
  id: string,
  patch: Partial<Omit<HotspotDTO, "id" | "propertyId" | "targetType">>
): Promise<boolean> {
  const db = getDb();
  if (db) {
    try {
      await db.update(hotspots).set(patch).where(eq(hotspots.id, id));
    } catch {
      // fallback
    }
  }
  for (const p of getMemoryStore().properties) {
    const hs = p.hotspots.find((h) => h.id === id);
    if (hs) {
      Object.assign(hs, patch);
      return true;
    }
  }
  return true;
}

export async function deleteHotspot(id: string): Promise<boolean> {
  const db = getDb();
  if (db) {
    try {
      await db.delete(hotspots).where(eq(hotspots.id, id));
    } catch {
      // fallback
    }
  }
  for (const p of getMemoryStore().properties) {
    p.hotspots = p.hotspots.filter((h) => h.id !== id);
  }
  return true;
}

// --- Inquiries ---
export async function listInquiries(): Promise<InquiryDTO[]> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(inquiries)
        .orderBy(desc(inquiries.createdAt));
      if (rows.length > 0) {
        return rows.map((r) => ({
          id: r.id,
          name: r.name,
          phone: r.phone,
          email: r.email,
          interestType: r.interestType,
          propertyId: r.propertyId,
          propertyTitle: r.propertyTitle,
          selectedRef: r.selectedRef,
          message: r.message,
          status: r.status,
          adminNotes: r.adminNotes,
          createdAt: r.createdAt.toISOString(),
        }));
      }
    } catch {
      // fallback
    }
  }
  return getMemoryStore().inquiries;
}

export async function createInquiry(input: {
  name: string;
  phone: string;
  email: string;
  interestType: string;
  propertyId?: string | null;
  propertyTitle?: string | null;
  selectedRef?: string | null;
  message: string;
}): Promise<InquiryDTO> {
  const now = new Date();
  const record: InquiryDTO = {
    id: `inq-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name,
    phone: input.phone,
    email: input.email,
    interestType: input.interestType,
    propertyId: input.propertyId ?? null,
    propertyTitle: input.propertyTitle ?? null,
    selectedRef: input.selectedRef ?? null,
    message: input.message,
    status: "new",
    adminNotes: "",
    createdAt: now.toISOString(),
  };

  const db = getDb();
  if (db) {
    try {
      await db.insert(inquiries).values({
        id: record.id,
        name: record.name,
        phone: record.phone,
        email: record.email,
        interestType: record.interestType,
        propertyId: record.propertyId,
        propertyTitle: record.propertyTitle,
        selectedRef: record.selectedRef,
        message: record.message,
        status: "new",
        adminNotes: "",
      });
      return record;
    } catch {
      // fallback
    }
  }

  getMemoryStore().inquiries.unshift(record);
  return record;
}

export async function updateInquiry(
  id: string,
  payload: { status: InquiryStatus; adminNotes?: string | null }
): Promise<InquiryDTO | null> {
  const db = getDb();
  if (db) {
    try {
      await db
        .update(inquiries)
        .set({
          status: payload.status,
          adminNotes: payload.adminNotes ?? "",
        })
        .where(eq(inquiries.id, id));
    } catch {
      // fallback
    }
  }
  const item = getMemoryStore().inquiries.find((i) => i.id === id);
  if (item) {
    item.status = payload.status;
    if (payload.adminNotes !== undefined) item.adminNotes = payload.adminNotes;
    return item;
  }
  return null;
}

// --- Site Settings & Hero Banner ---
export async function getSiteSettings(): Promise<SiteSettingsDTO> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(siteSettings)
        .where(eq(siteSettings.id, "default"));
      if (rows[0]) {
        const s = rows[0];
        return {
          ...s,
          contactPageContent: {
            ...DEFAULT_CONTACT_PAGE_CONTENT,
            ...(s.contactPageContent || {}),
          },
          updatedAt: s.updatedAt.toISOString(),
        };
      }
    } catch {
      // fallback
    }
  }
  const mem = getMemoryStore().settings;
  return {
    ...mem,
    contactPageContent: {
      ...DEFAULT_CONTACT_PAGE_CONTENT,
      ...(mem.contactPageContent || {}),
    },
  };
}

export async function updateSiteSettings(
  input: Omit<SiteSettingsDTO, "id" | "updatedAt" | "contactPageContent"> & {
    contactPageContent?: ContactPageContentDTO;
  }
): Promise<SiteSettingsDTO> {
  const existing = await getSiteSettings();
  const mergedContact: ContactPageContentDTO = input.contactPageContent
    ? { ...DEFAULT_CONTACT_PAGE_CONTENT, ...input.contactPageContent }
    : existing.contactPageContent;

  const fullPayload = {
    ...input,
    contactPageContent: mergedContact,
  };

  const updated: SiteSettingsDTO = {
    id: "default",
    ...fullPayload,
    updatedAt: new Date().toISOString(),
  };

  const db = getDb();
  if (db) {
    try {
      await db
        .insert(siteSettings)
        .values({
          id: "default",
          ...fullPayload,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: siteSettings.id,
          set: {
            ...fullPayload,
            updatedAt: new Date(),
          },
        });
    } catch {
      // fallback
    }
  }

  getMemoryStore().settings = updated;
  return updated;
}

export async function patchHeroBannerSettings(patch: {
  heroBannerEnabled: boolean;
  heroBannerMediaUrl: string;
  heroBannerMobileUrl: string;
  heroBannerTitle: string;
  heroBannerSubtitle: string;
  heroBannerCtaText: string;
  heroBannerCtaLink: string;
}): Promise<SiteSettingsDTO> {
  const current = await getSiteSettings();
  return updateSiteSettings({
    companyName: current.companyName,
    tagline: current.tagline,
    phone: current.phone,
    whatsapp: current.whatsapp,
    supportEmail: current.supportEmail,
    salesHotline: current.salesHotline,
    officeAddress: current.officeAddress,
    workingHours: current.workingHours,
    socialLinksJson: current.socialLinksJson,
    bannerEnabled: current.bannerEnabled,
    bannerText: current.bannerText,
    bannerLink: current.bannerLink,
    statProjects: current.statProjects,
    statPlotsSold: current.statPlotsSold,
    statHappyClients: current.statHappyClients,
    contactPageContent: current.contactPageContent,
    ...patch,
  });
}

export async function findAdminByEmail(
  email: string
): Promise<AdminAccountRecord | null> {
  const normalized = email.trim().toLowerCase();
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.email, normalized));
      if (rows[0]) {
        return {
          id: rows[0].id,
          email: rows[0].email,
          name: rows[0].name,
          passwordHash: rows[0].passwordHash,
          role: rows[0].role,
        };
      }
    } catch {
      // fallback
    }
  }
  return (
    getMemoryStore().admins.find((a) => a.email.toLowerCase() === normalized) ??
    null
  );
}
