"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Upload,
  Plus,
  Trash2,
  CheckCircle2,
  MousePointerClick,
  Video,
  Image as ImageIcon,
  Save,
  Building2,
  Layers,
  ExternalLink,
} from "lucide-react";
import {
  PropertyDTO,
  ApartmentFloorDTO,
  UnitRoomDTO,
  LandPlotItemDTO,
  LandGalleryImageDTO,
  AvailabilityStatus,
} from "@/lib/types";
import { statusColorClasses, statusDotColor } from "@/lib/format";

export function HotspotWorkspaceClient({
  initialProperties,
  companyName,
  initialPropertyId,
}: {
  initialProperties: PropertyDTO[];
  companyName: string;
  initialPropertyId?: string;
}) {
  const [properties, setProperties] =
    useState<PropertyDTO[]>(initialProperties);
  const startProp =
    initialProperties.find((p) => p.id === initialPropertyId) ??
    initialProperties[0];

  const [selectedPropId, setSelectedPropId] = useState<string>(
    startProp?.id || ""
  );

  // For Apartments: "EXTERIOR_BANDS" vs "FLOOR_ROOMS"
  const [aptStep, setAptStep] = useState<"EXTERIOR_BANDS" | "FLOOR_ROOMS">(
    "EXTERIOR_BANDS"
  );
  const [selectedFloorId, setSelectedFloorId] = useState<string>(
    startProp?.floors[0]?.id || ""
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    startProp?.floors[0]?.rooms[0]?.id || ""
  );
  const [selectedPlotId, setSelectedPlotId] = useState<string>(
    startProp?.landPlots[0]?.id || ""
  );
  const [selectedLandImageId, setSelectedLandImageId] = useState<string>(
    startProp?.landGalleryImages?.[0]?.id || ""
  );

  const [placeMode, setPlaceMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);

  // Pointer drag/resize state
  const dragState = useRef<{
    kind: "plot-move" | "plot-resize" | "band-move" | "band-resize" | "room-move";
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const activeProp =
    properties.find((p) => p.id === selectedPropId) ?? properties[0];

  const landImages: LandGalleryImageDTO[] =
    activeProp?.type === "land"
      ? activeProp.landGalleryImages && activeProp.landGalleryImages.length > 0
        ? activeProp.landGalleryImages
        : [
            {
              id: `${activeProp.id}-img-default`,
              url: activeProp.landOverheadImageUrl || activeProp.baseMapUrl,
              caption: "Master Land Layout",
            },
          ]
      : [];

  const activeLandImage: LandGalleryImageDTO | null =
    landImages.find((img) => img.id === selectedLandImageId) ??
    landImages[0] ??
    null;

  const activeLandImageUrl =
    activeLandImage?.url ||
    activeProp?.landOverheadImageUrl ||
    activeProp?.baseMapUrl ||
    "/media/land-masterplan.jpg";

  const plotsOnActiveImage: LandPlotItemDTO[] =
    activeProp?.type === "land"
      ? activeProp.landPlots.filter((pl) => {
          const target =
            pl.targetImageUrl ||
            activeProp.landOverheadImageUrl ||
            activeProp.baseMapUrl;
          if (target === activeLandImageUrl) return true;
          if (
            activeLandImage?.id === landImages[0]?.id &&
            !landImages.some((g) => g.url === target)
          ) {
            return true;
          }
          return false;
        })
      : [];

  const activeFloor =
    activeProp?.floors.find((f) => f.id === selectedFloorId) ??
    activeProp?.floors[0] ??
    null;
  const activeRoom =
    activeFloor?.rooms.find((r) => r.id === selectedRoomId) ??
    activeFloor?.rooms[0] ??
    null;
  const activePlot =
    plotsOnActiveImage.find((pl) => pl.id === selectedPlotId) ??
    plotsOnActiveImage[0] ??
    activeProp?.landPlots.find((pl) => pl.id === selectedPlotId) ??
    null;

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const reloadProperties = async () => {
    const res = await fetch("/api/properties?includeDrafts=1");
    if (res.ok) {
      const data = await res.json();
      setProperties(data.properties);
    }
  };

  const uploadFile = async (file: File, key: string): Promise<string | null> => {
    setUploading(key);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    setUploading(null);
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Upload failed");
      return null;
    }
    return data.url as string;
  };

  // Click-to-place new Plot, Floor Band, or Room Hotspot
  const handleCanvasClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (!placeMode || !activeProp || !canvasBoxRef.current) return;
    const rect = canvasBoxRef.current.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);

    if (activeProp.type === "land") {
      const num = `P-${String(activeProp.landPlots.length + 1).padStart(2, "0")}`;
      const rate = activeProp.pricePerSqFt || 5000;
      const res = await fetch("/api/admin/land-plots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: activeProp.id,
          plotNumber: num,
          label: `Plot ${num}`,
          dimensions: "30' × 50'",
          areaSqFt: 1500,
          pricePerSqFt: rate,
          totalPrice: 1500 * rate,
          facing: activeProp.facing,
          status: "available",
          targetImageUrl: activeLandImageUrl,
          xPercent: Math.max(2, Math.min(88, xPct - 5)),
          yPercent: Math.max(2, Math.min(84, yPct - 7)),
          widthPercent: 11,
          heightPercent: 14,
          scrollTourMediaUrl: activeLandImageUrl,
          scrollTourVideoUrl: "",
          description: "Click-placed freehold plot parcel.",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await reloadProperties();
        setSelectedPlotId(data.plot.id);
        setPlaceMode(false);
        notify(`Placed ${data.plot.label}! Drag to move or resize.`);
      }
      return;
    }

    if (aptStep === "EXTERIOR_BANDS") {
      const nextFlNum =
        activeProp.floors.reduce(
          (max, f) => Math.max(max, f.floorNumber),
          0
        ) + 1;
      const res = await fetch("/api/admin/floors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: activeProp.id,
          floorNumber: nextFlNum,
          label: `Floor ${nextFlNum} — Sky Residences`,
          exteriorBandCoordsJson: {
            topPercent: Math.max(4, Math.min(86, yPct - 5)),
            heightPercent: 10,
            leftPercent: 15,
            widthPercent: 70,
          },
          floorPlanImageUrl: "/media/apartment-floorplan.jpg",
          status: "available",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await reloadProperties();
        setSelectedFloorId(data.floor.id);
        setPlaceMode(false);
        notify(`Placed Floor ${nextFlNum} band on exterior!`);
      }
    } else if (activeFloor) {
      const count = activeFloor.rooms.length + 1;
      const res = await fetch("/api/admin/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          floorId: activeFloor.id,
          propertyId: activeProp.id,
          unitNumber: `Flat ${activeFloor.floorNumber}01`,
          roomName: `Room ${count}`,
          dimensions: "15' × 12'",
          areaSqFt: 180,
          price: activeProp.price,
          facing: activeProp.facing,
          status: "available",
          xPercent: Math.max(4, Math.min(94, xPct)),
          yPercent: Math.max(4, Math.min(94, yPct)),
          widthPercent: 14,
          heightPercent: 14,
          scrollTourMediaUrl: "/media/room-living.jpg",
          scrollTourVideoUrl: "",
          externalTourUrl: "",
          description: "Interactive room configured for 3D scroll walkthrough.",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await reloadProperties();
        setSelectedRoomId(data.room.id);
        setPlaceMode(false);
        notify(`Placed ${data.room.roomName} on Floor ${activeFloor.floorNumber}!`);
      }
    }
  };

  // Pointer Drag & Resize Handlers on Canvas
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragState.current;
    if (!st || !canvasBoxRef.current || !activeProp) return;
    const rect = canvasBoxRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - st.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - st.startY) / rect.height) * 100;

    if (st.kind === "plot-move") {
      updateLocalPlot(st.id, {
        xPercent: Math.round(Math.max(0, Math.min(92, st.origX + dxPct))),
        yPercent: Math.round(Math.max(0, Math.min(90, st.origY + dyPct))),
      });
    } else if (st.kind === "plot-resize") {
      updateLocalPlot(st.id, {
        widthPercent: Math.round(Math.max(4, Math.min(50, st.origW + dxPct))),
        heightPercent: Math.round(Math.max(4, Math.min(50, st.origH + dyPct))),
      });
    } else if (st.kind === "band-move") {
      const nextBand = {
        leftPercent: Math.round(Math.max(0, Math.min(85, st.origX + dxPct))),
        topPercent: Math.round(Math.max(0, Math.min(90, st.origY + dyPct))),
        widthPercent: st.origW,
        heightPercent: st.origH,
      };
      updateLocalFloor(st.id, {
        floorBandCoordsJson: nextBand,
        exteriorBandCoordsJson: nextBand,
      });
    } else if (st.kind === "band-resize") {
      const nextBand = {
        leftPercent: st.origX,
        topPercent: st.origY,
        widthPercent: Math.round(Math.max(10, Math.min(98, st.origW + dxPct))),
        heightPercent: Math.round(Math.max(4, Math.min(40, st.origH + dyPct))),
      };
      updateLocalFloor(st.id, {
        floorBandCoordsJson: nextBand,
        exteriorBandCoordsJson: nextBand,
      });
    } else if (st.kind === "room-move") {
      const nextX = Math.round(Math.max(2, Math.min(96, st.origX + dxPct)));
      const nextY = Math.round(Math.max(2, Math.min(96, st.origY + dyPct)));
      updateLocalRoom(st.id, {
        xPercent: nextX,
        yPercent: nextY,
        roomHotspotCoordsJson: {
          xPercent: nextX,
          yPercent: nextY,
          widthPercent: st.origW,
          heightPercent: st.origH,
        },
      });
    }
  };

  const handlePointerUp = () => {
    dragState.current = null;
  };

  const updateLocalPlot = (plotId: string, patch: Partial<LandPlotItemDTO>) => {
    if (!activeProp) return;
    setProperties((prev) =>
      prev.map((p) =>
        p.id === activeProp.id
          ? {
              ...p,
              landPlots: p.landPlots.map((pl) =>
                pl.id === plotId ? { ...pl, ...patch } : pl
              ),
            }
          : p
      )
    );
  };

  const updateLocalFloor = (
    floorId: string,
    patch: Partial<ApartmentFloorDTO>
  ) => {
    if (!activeProp) return;
    setProperties((prev) =>
      prev.map((p) =>
        p.id === activeProp.id
          ? {
              ...p,
              floors: p.floors.map((fl) =>
                fl.id === floorId ? { ...fl, ...patch } : fl
              ),
            }
          : p
      )
    );
  };

  const updateLocalRoom = (roomId: string, patch: Partial<UnitRoomDTO>) => {
    if (!activeProp || !activeFloor) return;
    setProperties((prev) =>
      prev.map((p) =>
        p.id === activeProp.id
          ? {
              ...p,
              floors: p.floors.map((fl) =>
                fl.id === activeFloor.id
                  ? {
                      ...fl,
                      rooms: fl.rooms.map((rm) =>
                        rm.id === roomId ? { ...rm, ...patch } : rm
                      ),
                    }
                  : fl
              ),
            }
          : p
      )
    );
  };

  const savePlotToDb = async (pl: LandPlotItemDTO) => {
    const res = await fetch(`/api/admin/land-plots/${pl.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        plotNumber: pl.plotNumber,
        label: pl.label,
        dimensions: pl.dimensions,
        areaSqFt: Number(pl.areaSqFt),
        pricePerSqFt: Number(pl.pricePerSqFt),
        totalPrice: Number(pl.totalPrice),
        facing: pl.facing,
        status: pl.status,
        targetImageUrl: pl.targetImageUrl || activeLandImageUrl,
        xPercent: Number(pl.xPercent),
        yPercent: Number(pl.yPercent),
        widthPercent: Number(pl.widthPercent),
        heightPercent: Number(pl.heightPercent),
        scrollTourMediaUrl: pl.scrollTourMediaUrl,
        scrollTourVideoUrl: pl.scrollTourVideoUrl || "",
        description: pl.description,
      }),
    });
    if (res.ok) {
      await reloadProperties();
      notify(`Saved ${pl.label} to PostgreSQL!`);
    }
  };

  const saveFloorToDb = async (fl: ApartmentFloorDTO) => {
    const coords = fl.floorBandCoordsJson || fl.exteriorBandCoordsJson;
    const res = await fetch(`/api/admin/floors/${fl.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        floorNumber: Number(fl.floorNumber),
        label: fl.label,
        floorBandCoordsJson: coords,
        exteriorBandCoordsJson: coords,
        floorPlanImageUrl: fl.floorPlanImageUrl,
        status: fl.status,
      }),
    });
    if (res.ok) {
      await reloadProperties();
      notify(`Saved ${fl.label} band to PostgreSQL!`);
    }
  };

  const saveRoomToDb = async (rm: UnitRoomDTO) => {
    const videoUrl = rm.roomScrollVideoUrl || rm.scrollTourVideoUrl || "";
    const res = await fetch(`/api/admin/rooms/${rm.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        unitNumber: rm.unitNumber,
        roomName: rm.roomName,
        dimensions: rm.dimensions,
        areaSqFt: Number(rm.areaSqFt),
        price: Number(rm.price),
        facing: rm.facing,
        status: rm.status,
        xPercent: Number(rm.xPercent),
        yPercent: Number(rm.yPercent),
        widthPercent: Number(rm.widthPercent),
        heightPercent: Number(rm.heightPercent),
        roomHotspotCoordsJson: {
          xPercent: Number(rm.xPercent),
          yPercent: Number(rm.yPercent),
          widthPercent: Number(rm.widthPercent),
          heightPercent: Number(rm.heightPercent),
        },
        roomScrollVideoUrl: videoUrl,
        scrollTourMediaUrl: rm.scrollTourMediaUrl,
        scrollTourVideoUrl: videoUrl,
        externalTourUrl: rm.externalTourUrl || "",
        description: rm.description,
      }),
    });
    if (res.ok) {
      await reloadProperties();
      notify(`Saved "${rm.roomName}" scroll walkthrough tour to PostgreSQL!`);
    }
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="min-h-screen bg-slate-100 pb-16 select-none"
    >
      {toast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-950 text-white border border-[#C8923A] shadow-xl text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Workspace Bar */}
      <div className="bg-[#0B1220] text-white border-b border-slate-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Admin
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold">
                Visual Hotspot, Floor & Room Workspace · {companyName}
              </h1>
              <p className="text-xs text-slate-400">
                Click, drag, and resize Land Plot boxes, Apartment Exterior
                Floor Bands, and 3D Scroll-Tour Room Hotspots.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={activeProp?.id || ""}
              onChange={(e) => {
                const next = properties.find((p) => p.id === e.target.value);
                setSelectedPropId(e.target.value);
                setSelectedFloorId(next?.floors[0]?.id || "");
                setSelectedRoomId(next?.floors[0]?.rooms[0]?.id || "");
                setSelectedPlotId(next?.landPlots[0]?.id || "");
                setSelectedLandImageId(next?.landGalleryImages?.[0]?.id || "");
                setAptStep("EXTERIOR_BANDS");
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs font-semibold text-white"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.type === "apartment" ? "Apartment" : "Land"})
                  {!p.isPublished ? " [DRAFT]" : ""}
                </option>
              ))}
            </select>

            {activeProp && (
              <>
                <Link
                  href={`/tours/${activeProp.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C8923A] text-slate-950 text-xs font-extrabold"
                >
                  Interactive Tour (/tours/{activeProp.slug}){" "}
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href={`/properties/${activeProp.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-bold transition"
                >
                  Custom Page (/properties/{activeProp.slug}){" "}
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {activeProp && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
          {/* Land Multi-Photo Switcher & Uploader for In-Image Plot Selection */}
          {activeProp.type === "land" && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Multi-Picture Land Plot Canvas ({landImages.length}{" "}
                    {landImages.length === 1 ? "Picture" : "Pictures"})
                  </span>
                  <p className="text-xs text-slate-500">
                    Select an uploaded land picture below or upload additional
                    plot photos to draw clickable plot boxes directly on each
                    image.
                  </p>
                </div>

                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition">
                  <Plus className="w-3.5 h-3.5 text-[#E5B35C]" />
                  <span>
                    {uploading === "addLandPic"
                      ? "Uploading Picture..."
                      : "Upload New Plot Picture"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadFile(f, "addLandPic");
                      if (!url) return;
                      const newImg: LandGalleryImageDTO = {
                        id: `land-img-${Date.now().toString(36)}`,
                        url,
                        caption: `Plot View ${landImages.length + 1}`,
                      };
                      const nextGallery = [...landImages, newImg];
                      const res = await fetch(
                        `/api/properties/${activeProp.id}`,
                        {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            landGalleryImages: nextGallery,
                          }),
                        }
                      );
                      if (res.ok) {
                        await reloadProperties();
                        setSelectedLandImageId(newImg.id);
                        notify(
                          "Added new plot picture! Click 'Click-to-Place New Plot Box' to draw plots on it."
                        );
                      }
                    }}
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {landImages.map((img, idx) => {
                  const isCurrent = activeLandImage?.id === img.id;
                  const count = activeProp.landPlots.filter((pl) => {
                    const t =
                      pl.targetImageUrl ||
                      activeProp.landOverheadImageUrl ||
                      activeProp.baseMapUrl;
                    return (
                      t === img.url ||
                      (idx === 0 && !landImages.some((g) => g.url === t))
                    );
                  }).length;

                  return (
                    <div
                      key={img.id}
                      className={`inline-flex items-center gap-2.5 p-1.5 pr-3 rounded-xl border text-xs transition cursor-pointer ${
                        isCurrent
                          ? "bg-[#0F172A] text-white border-[#C8923A] ring-2 ring-[#C8923A]/30"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200"
                      }`}
                      onClick={() => {
                        setSelectedLandImageId(img.id);
                        const firstOnImg = activeProp.landPlots.find(
                          (pl) =>
                            (pl.targetImageUrl ||
                              activeProp.landOverheadImageUrl ||
                              activeProp.baseMapUrl) === img.url
                        );
                        setSelectedPlotId(firstOnImg?.id || "");
                      }}
                    >
                      <img
                        src={img.url}
                        alt={img.caption}
                        className="w-12 h-9 rounded-lg object-cover shrink-0"
                      />
                      <div className="text-left">
                        <p className="font-bold leading-tight">
                          {img.caption || `Picture ${idx + 1}`}
                        </p>
                        <p
                          className={`text-[10px] ${
                            isCurrent ? "text-[#E5B35C]" : "text-slate-500"
                          }`}
                        >
                          {count} selectable {count === 1 ? "plot" : "plots"}
                        </p>
                      </div>
                      {landImages.length > 1 && (
                        <button
                          type="button"
                          title="Remove this picture"
                          onClick={async (ev) => {
                            ev.stopPropagation();
                            if (
                              !window.confirm(
                                "Remove this picture from the land gallery?"
                              )
                            )
                              return;
                            const nextGallery = landImages.filter(
                              (g) => g.id !== img.id
                            );
                            await fetch(`/api/properties/${activeProp.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                landGalleryImages: nextGallery,
                              }),
                            });
                            await reloadProperties();
                            setSelectedLandImageId(nextGallery[0]?.id || "");
                            notify("Removed picture from land gallery");
                          }}
                          className={`ml-1 p-1 rounded-md ${
                            isCurrent
                              ? "hover:bg-white/15 text-rose-300"
                              : "hover:bg-rose-50 text-rose-600"
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {activeLandImage && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1 text-xs">
                  <span className="text-slate-500 font-semibold">
                    Picture Caption:
                  </span>
                  <input
                    type="text"
                    value={activeLandImage.caption}
                    onChange={(e) => {
                      const val = e.target.value;
                      setProperties((prev) =>
                        prev.map((p) =>
                          p.id === activeProp.id
                            ? {
                                ...p,
                                landGalleryImages: landImages.map((g) =>
                                  g.id === activeLandImage.id
                                    ? { ...g, caption: val }
                                    : g
                                ),
                              }
                            : p
                        )
                      );
                    }}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/properties/${activeProp.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          landGalleryImages: landImages,
                        }),
                      });
                      await reloadProperties();
                      notify("Saved picture caption to PostgreSQL!");
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#0F172A] text-white font-bold"
                  >
                    Save Caption
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Apartment Mode Sub-Tabs: Building Exterior Bands vs Floor Layout Rooms */}
          {activeProp.type === "apartment" && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-3">
              <div className="inline-flex p-1 rounded-xl bg-slate-100 text-xs">
                <button
                  type="button"
                  onClick={() => setAptStep("EXTERIOR_BANDS")}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold transition ${
                    aptStep === "EXTERIOR_BANDS"
                      ? "bg-[#0F172A] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  1. Exterior & Floor Bands ({activeProp.floors.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAptStep("FLOOR_ROOMS")}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold transition ${
                    aptStep === "FLOOR_ROOMS"
                      ? "bg-[#0F172A] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  2. Floor Layout & Room Hotspots
                </button>
              </div>

              {aptStep === "FLOOR_ROOMS" && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-slate-500 font-semibold mr-1">
                    Editing Floor:
                  </span>
                  {activeProp.floors.map((fl) => (
                    <button
                      key={fl.id}
                      type="button"
                      onClick={() => {
                        setSelectedFloorId(fl.id);
                        setSelectedRoomId(fl.rooms[0]?.id || "");
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                        activeFloor?.id === fl.id
                          ? "bg-[#C8923A] text-slate-950 border-[#C8923A]"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      Floor {fl.floorNumber}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT 8 COLS: INTERACTIVE DRAG & RESIZE VISUAL CANVAS */}
            <div className="lg:col-span-8 rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPlaceMode((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                    placeMode
                      ? "bg-[#C8923A] text-slate-950 ring-4 ring-[#C8923A]/30"
                      : "bg-[#0F172A] text-white hover:bg-slate-800"
                  }`}
                >
                  <MousePointerClick className="w-4 h-4" />
                  {placeMode
                    ? "Click Anywhere on Image to Place..."
                    : activeProp.type === "land"
                    ? "Click-to-Place New Plot Box"
                    : aptStep === "EXTERIOR_BANDS"
                    ? "Click-to-Place New Floor Band"
                    : "Click-to-Place New Room Hotspot"}
                </button>

                {/* Context-Aware Image Uploader */}
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#A97624]" />
                  <span>
                    {uploading === "canvasBg"
                      ? "Uploading..."
                      : activeProp.type === "land"
                      ? "Upload Overhead Land Image"
                      : aptStep === "EXTERIOR_BANDS"
                      ? "Upload Full Cutaway Apartment Exterior"
                      : `Upload Floor ${activeFloor?.floorNumber || ""} Layout Image`}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadFile(f, "canvasBg");
                      if (!url) return;

                      if (activeProp.type === "land") {
                        const prevUrl = activeLandImageUrl;
                        const updatedGallery = landImages.map((g, idx) =>
                          g.id === activeLandImage?.id || (idx === 0 && !activeLandImage)
                            ? { ...g, url }
                            : g
                        );
                        const isFirst =
                          !activeLandImage || activeLandImage.id === landImages[0]?.id;
                        await fetch(`/api/properties/${activeProp.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            landGalleryImages: updatedGallery,
                            ...(isFirst
                              ? { landOverheadImageUrl: url, baseMapUrl: url }
                              : {}),
                          }),
                        });
                        // Keep existing plots on this replaced picture bound to the new URL
                        await Promise.all(
                          plotsOnActiveImage
                            .filter((pl) => pl.targetImageUrl === prevUrl)
                            .map((pl) =>
                              fetch(`/api/admin/land-plots/${pl.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ targetImageUrl: url }),
                              })
                            )
                        );
                      } else if (aptStep === "EXTERIOR_BANDS") {
                        await fetch(`/api/properties/${activeProp.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            apartmentCutawayImageUrl: url,
                            exteriorImageUrl: url,
                          }),
                        });
                      } else if (activeFloor) {
                        await fetch(`/api/admin/floors/${activeFloor.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ floorPlanImageUrl: url }),
                        });
                      }
                      await reloadProperties();
                      notify("Background image updated in PostgreSQL!");
                    }}
                  />
                </label>
              </div>

              <div
                ref={canvasBoxRef}
                onClick={handleCanvasClick}
                className={`relative w-full aspect-[16/10] rounded-2xl overflow-hidden border-2 bg-slate-900 ${
                  placeMode
                    ? "border-[#C8923A] cursor-crosshair"
                    : "border-slate-200"
                }`}
              >
                <img
                  src={
                    activeProp.type === "land"
                      ? activeLandImageUrl
                      : aptStep === "EXTERIOR_BANDS"
                      ? activeProp.apartmentCutawayImageUrl ||
                        activeProp.exteriorImageUrl ||
                        activeProp.heroMediaUrl
                      : activeFloor?.floorPlanImageUrl || activeProp.baseMapUrl
                  }
                  alt={activeProp.title}
                  draggable={false}
                  className="w-full h-full object-cover pointer-events-none"
                />

                {/* LAND PLOTS DRAGGABLE & RESIZABLE BOXES ON ACTIVE PICTURE */}
                {activeProp.type === "land" &&
                  plotsOnActiveImage.map((pl) => {
                    const isSelected = pl.id === activePlot?.id;
                    const bgClass =
                      pl.status === "available"
                        ? "bg-emerald-500/45 border-emerald-300 text-white"
                        : pl.status === "reserved"
                        ? "bg-amber-400/55 border-amber-200 text-slate-950"
                        : "bg-rose-500/55 border-rose-300 text-white";

                    return (
                      <div
                        key={pl.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedPlotId(pl.id);
                          dragState.current = {
                            kind: "plot-move",
                            id: pl.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: pl.xPercent,
                            origY: pl.yPercent,
                            origW: pl.widthPercent,
                            origH: pl.heightPercent,
                          };
                        }}
                        style={{
                          left: `${pl.xPercent}%`,
                          top: `${pl.yPercent}%`,
                          width: `${pl.widthPercent}%`,
                          height: `${pl.heightPercent}%`,
                        }}
                        className={`absolute rounded-md border-2 flex items-center justify-center text-[10px] font-extrabold cursor-move ${bgClass} ${
                          isSelected
                            ? "ring-4 ring-white z-20"
                            : "z-10 opacity-90"
                        }`}
                      >
                        <span>{pl.plotNumber}</span>
                        {/* Bottom-Right Resize Handle */}
                        <span
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedPlotId(pl.id);
                            dragState.current = {
                              kind: "plot-resize",
                              id: pl.id,
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: pl.xPercent,
                              origY: pl.yPercent,
                              origW: pl.widthPercent,
                              origH: pl.heightPercent,
                            };
                          }}
                          className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-[#C8923A] border-2 border-slate-950 cursor-nwse-resize"
                        />
                      </div>
                    );
                  })}

                {/* APARTMENT EXTERIOR DRAGGABLE & RESIZABLE FLOOR BANDS */}
                {activeProp.type === "apartment" &&
                  aptStep === "EXTERIOR_BANDS" &&
                  activeProp.floors.map((fl) => {
                    const isSelected = fl.id === activeFloor?.id;
                    const c =
                      fl.floorBandCoordsJson || fl.exteriorBandCoordsJson;
                    return (
                      <div
                        key={fl.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedFloorId(fl.id);
                          dragState.current = {
                            kind: "band-move",
                            id: fl.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: c.leftPercent,
                            origY: c.topPercent,
                            origW: c.widthPercent,
                            origH: c.heightPercent,
                          };
                        }}
                        style={{
                          left: `${c.leftPercent}%`,
                          top: `${c.topPercent}%`,
                          width: `${c.widthPercent}%`,
                          height: `${c.heightPercent}%`,
                        }}
                        className={`absolute rounded-xl border-2 px-3 flex items-center justify-between text-xs font-extrabold text-white bg-slate-950/55 cursor-move ${
                          isSelected
                            ? "border-[#C8923A] ring-4 ring-[#C8923A]/40 z-20"
                            : "border-white/60 z-10"
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${statusDotColor(
                              fl.status
                            )}`}
                          />
                          Floor {fl.floorNumber}
                        </span>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFloorId(fl.id);
                            setSelectedRoomId(fl.rooms[0]?.id || "");
                            setAptStep("FLOOR_ROOMS");
                          }}
                          className="px-2 py-0.5 rounded bg-[#C8923A] text-slate-950 text-[10px] font-extrabold"
                        >
                          Edit Rooms →
                        </button>
                        <span
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedFloorId(fl.id);
                            dragState.current = {
                              kind: "band-resize",
                              id: fl.id,
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: c.leftPercent,
                              origY: c.topPercent,
                              origW: c.widthPercent,
                              origH: c.heightPercent,
                            };
                          }}
                          className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-[#C8923A] border-2 border-slate-950 cursor-nwse-resize"
                        />
                      </div>
                    );
                  })}

                {/* APARTMENT FLOOR PLAN DRAGGABLE ROOM HOTSPOTS */}
                {activeProp.type === "apartment" &&
                  aptStep === "FLOOR_ROOMS" &&
                  activeFloor?.rooms.map((rm) => {
                    const isSelected = rm.id === activeRoom?.id;
                    return (
                      <div
                        key={rm.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedRoomId(rm.id);
                          dragState.current = {
                            kind: "room-move",
                            id: rm.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: rm.xPercent,
                            origY: rm.yPercent,
                            origW: rm.widthPercent,
                            origH: rm.heightPercent,
                          };
                        }}
                        style={{
                          left: `${rm.xPercent}%`,
                          top: `${rm.yPercent}%`,
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-full text-[11px] font-bold border bg-slate-950/90 text-white flex items-center gap-1.5 cursor-move ${
                          isSelected
                            ? "border-[#C8923A] ring-4 ring-[#C8923A]/40 z-20"
                            : "border-white/50 z-10"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${statusDotColor(
                            rm.status
                          )}`}
                        />
                        <span>{rm.roomName}</span>
                      </div>
                    );
                  })}
              </div>

              <p className="text-[11px] text-slate-500">
                Tip: Drag any box/pin to reposition it, drag the gold corner
                dot to resize, then click <strong>Save to PostgreSQL</strong> on
                the right.
              </p>
            </div>

            {/* RIGHT 4 COLS: CONTEXT-AWARE INSPECTOR & SAVE PANEL */}
            <div className="lg:col-span-4 rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-4 text-xs">
              {/* LAND PLOT INSPECTOR */}
              {activeProp.type === "land" && !activePlot && (
                <div className="py-10 text-center space-y-2 text-slate-500">
                  <MousePointerClick className="w-6 h-6 mx-auto text-[#C8923A]" />
                  <p className="font-semibold text-slate-700">
                    No plots placed on this picture yet
                  </p>
                  <p className="text-[11px]">
                    Click &ldquo;Click-to-Place New Plot Box&rdquo; and click
                    anywhere on the picture to draw a selectable plot region.
                  </p>
                </div>
              )}
              {activeProp.type === "land" && activePlot && (
                <>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-bold">
                        Editing Land Plot Box
                      </span>
                      <h2 className="text-base font-extrabold text-slate-900">
                        {activePlot.label}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm("Delete this plot box?")) return;
                        await fetch(`/api/admin/land-plots/${activePlot.id}`, {
                          method: "DELETE",
                        });
                        await reloadProperties();
                        notify("Plot deleted");
                      }}
                      className="p-2 rounded-xl bg-rose-50 text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Plot #
                      </label>
                      <input
                        type="text"
                        value={activePlot.plotNumber}
                        onChange={(e) =>
                          updateLocalPlot(activePlot.id, {
                            plotNumber: e.target.value,
                            label: `Plot ${e.target.value}`,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Status (Color)
                      </label>
                      <select
                        value={activePlot.status}
                        onChange={(e) =>
                          updateLocalPlot(activePlot.id, {
                            status: e.target.value as AvailabilityStatus,
                          })
                        }
                        className={`w-full px-2.5 py-1.5 rounded-lg border font-bold ${statusColorClasses(
                          activePlot.status
                        )}`}
                      >
                        <option value="available">Available (Green)</option>
                        <option value="reserved">Reserved (Yellow)</option>
                        <option value="sold">Sold (Red)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Dimensions
                      </label>
                      <input
                        type="text"
                        value={activePlot.dimensions}
                        onChange={(e) =>
                          updateLocalPlot(activePlot.id, {
                            dimensions: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Area (sq.ft.)
                      </label>
                      <input
                        type="number"
                        value={activePlot.areaSqFt}
                        onChange={(e) => {
                          const area = Number(e.target.value);
                          updateLocalPlot(activePlot.id, {
                            areaSqFt: area,
                            totalPrice: area * activePlot.pricePerSqFt,
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Price / sq.ft. (₹)
                      </label>
                      <input
                        type="number"
                        value={activePlot.pricePerSqFt}
                        onChange={(e) => {
                          const rate = Number(e.target.value);
                          updateLocalPlot(activePlot.id, {
                            pricePerSqFt: rate,
                            totalPrice: activePlot.areaSqFt * rate,
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Facing
                      </label>
                      <input
                        type="text"
                        value={activePlot.facing}
                        onChange={(e) =>
                          updateLocalPlot(activePlot.id, {
                            facing: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 flex items-center gap-1 mb-1">
                      <ImageIcon className="w-3.5 h-3.5 text-[#A97624]" />
                      Ground Preview Photo / Video
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={activePlot.scrollTourMediaUrl}
                        onChange={(e) =>
                          updateLocalPlot(activePlot.id, {
                            scrollTourMediaUrl: e.target.value,
                          })
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                      />
                      <label className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white font-semibold cursor-pointer">
                        {uploading === "plotMedia" ? "..." : "Upload"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await uploadFile(f, "plotMedia");
                            if (url) {
                              updateLocalPlot(activePlot.id, {
                                scrollTourMediaUrl: url,
                              });
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 block">
                      Click Target on Overhead Land View
                    </span>
                    <Link
                      href={`/properties/${activeProp.slug}?plot=${encodeURIComponent(
                        activePlot.plotNumber
                      )}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-950 hover:underline break-all"
                    >
                      /properties/{activeProp.slug}?plot={activePlot.plotNumber}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() => savePlotToDb(activePlot)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 font-extrabold transition"
                  >
                    <Save className="w-4 h-4" />
                    Save Plot to PostgreSQL
                  </button>
                </>
              )}

              {/* APARTMENT EXTERIOR FLOOR BAND INSPECTOR */}
              {activeProp.type === "apartment" &&
                aptStep === "EXTERIOR_BANDS" &&
                activeFloor && (
                  <>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-[#A97624] font-bold">
                          Editing Exterior Floor Band
                        </span>
                        <h2 className="text-base font-extrabold text-slate-900">
                          Floor {activeFloor.floorNumber}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm("Delete this floor and its rooms?"))
                            return;
                          await fetch(`/api/admin/floors/${activeFloor.id}`, {
                            method: "DELETE",
                          });
                          await reloadProperties();
                          notify("Floor deleted");
                        }}
                        className="p-2 rounded-xl bg-rose-50 text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Floor Number
                          </label>
                          <input
                            type="number"
                            value={activeFloor.floorNumber}
                            onChange={(e) =>
                              updateLocalFloor(activeFloor.id, {
                                floorNumber: Number(e.target.value),
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Floor Status
                          </label>
                          <select
                            value={activeFloor.status}
                            onChange={(e) =>
                              updateLocalFloor(activeFloor.id, {
                                status: e.target.value as AvailabilityStatus,
                              })
                            }
                            className={`w-full px-2.5 py-1.5 rounded-lg border font-bold ${statusColorClasses(
                              activeFloor.status
                            )}`}
                          >
                            <option value="available">Available (Green)</option>
                            <option value="reserved">Reserved (Yellow)</option>
                            <option value="sold">Sold (Red)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">
                          Floor Title / Label
                        </label>
                        <input
                          type="text"
                          value={activeFloor.label}
                          onChange={(e) =>
                            updateLocalFloor(activeFloor.id, {
                              label: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => saveFloorToDb(activeFloor)}
                        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 font-extrabold transition"
                      >
                        <Save className="w-4 h-4" />
                        Save Floor Band to PostgreSQL
                      </button>

                      <button
                        type="button"
                        onClick={() => setAptStep("FLOOR_ROOMS")}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#0F172A] text-white font-bold"
                      >
                        Configure Rooms on Floor {activeFloor.floorNumber} →
                      </button>
                    </div>
                  </>
                )}

              {/* APARTMENT ROOM HOTSPOT & 3D SCROLL TOUR INSPECTOR */}
              {activeProp.type === "apartment" &&
                aptStep === "FLOOR_ROOMS" &&
                (activeRoom ? (
                  <>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-[#A97624] font-bold">
                          Floor {activeFloor?.floorNumber} · 3D Scroll Room Tour
                        </span>
                        <h2 className="text-base font-extrabold text-slate-900">
                          {activeRoom.roomName}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm("Remove this room hotspot?"))
                            return;
                          await fetch(`/api/admin/rooms/${activeRoom.id}`, {
                            method: "DELETE",
                          });
                          await reloadProperties();
                          notify("Room hotspot removed");
                        }}
                        className="p-2 rounded-xl bg-rose-50 text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">
                          Room Name
                        </label>
                        <input
                          type="text"
                          value={activeRoom.roomName}
                          onChange={(e) =>
                            updateLocalRoom(activeRoom.id, {
                              roomName: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">
                          Unit / Flat #
                        </label>
                        <input
                          type="text"
                          value={activeRoom.unitNumber}
                          onChange={(e) =>
                            updateLocalRoom(activeRoom.id, {
                              unitNumber: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">
                          Dimensions
                        </label>
                        <input
                          type="text"
                          value={activeRoom.dimensions}
                          onChange={(e) =>
                            updateLocalRoom(activeRoom.id, {
                              dimensions: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">
                          Status
                        </label>
                        <select
                          value={activeRoom.status}
                          onChange={(e) =>
                            updateLocalRoom(activeRoom.id, {
                              status: e.target.value as AvailabilityStatus,
                            })
                          }
                          className={`w-full px-2.5 py-1.5 rounded-lg border font-bold ${statusColorClasses(
                            activeRoom.status
                          )}`}
                        >
                          <option value="available">Available (Green)</option>
                          <option value="reserved">Reserved (Yellow)</option>
                          <option value="sold">Sold (Red)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 flex items-center gap-1 mb-1">
                        <ImageIcon className="w-3.5 h-3.5 text-[#A97624]" />
                        2D / Panoramic Room Image (3D Scroll Parallax)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={activeRoom.scrollTourMediaUrl}
                          onChange={(e) =>
                            updateLocalRoom(activeRoom.id, {
                              scrollTourMediaUrl: e.target.value,
                            })
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                        />
                        <label className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white font-semibold cursor-pointer">
                          {uploading === "rmImg" ? "..." : "Upload"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await uploadFile(f, "rmImg");
                              if (url) {
                                updateLocalRoom(activeRoom.id, {
                                  scrollTourMediaUrl: url,
                                });
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 flex items-center gap-1 mb-1">
                        <Video className="w-3.5 h-3.5 text-[#A97624]" />
                        Scroll Walkthrough Video (.mp4/.webm or URL)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="/media/aurelia-showcase.mp4"
                          value={
                            activeRoom.roomScrollVideoUrl ||
                            activeRoom.scrollTourVideoUrl ||
                            ""
                          }
                          onChange={(e) =>
                            updateLocalRoom(activeRoom.id, {
                              roomScrollVideoUrl: e.target.value,
                              scrollTourVideoUrl: e.target.value,
                            })
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                        />
                        <label className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white font-semibold cursor-pointer">
                          {uploading === "rmVid" ? "..." : "Upload"}
                          <input
                            type="file"
                            accept="video/mp4,video/webm"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await uploadFile(f, "rmVid");
                              if (url) {
                                updateLocalRoom(activeRoom.id, {
                                  roomScrollVideoUrl: url,
                                  scrollTourVideoUrl: url,
                                });
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900 block">
                        Scroll-Completion Destination
                      </span>
                      <Link
                        href={`/properties/${activeProp.slug}?floor=${
                          activeFloor?.floorNumber || 1
                        }&room=${encodeURIComponent(activeRoom.roomName)}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-slate-900 hover:underline break-all"
                      >
                        /properties/{activeProp.slug}?floor=
                        {activeFloor?.floorNumber || 1}&amp;room=
                        {activeRoom.roomName}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </Link>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        External 3D Tour URL (Optional Matterport / Kuula)
                      </label>
                      <input
                        type="text"
                        placeholder="https://..."
                        value={activeRoom.externalTourUrl || ""}
                        onChange={(e) =>
                          updateLocalRoom(activeRoom.id, {
                            externalTourUrl: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Room Description
                      </label>
                      <textarea
                        rows={2}
                        value={activeRoom.description}
                        onChange={(e) =>
                          updateLocalRoom(activeRoom.id, {
                            description: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => saveRoomToDb(activeRoom)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 font-extrabold transition"
                    >
                      <Save className="w-4 h-4" />
                      Save Room Tour to PostgreSQL
                    </button>
                  </>
                ) : (
                  <div className="py-12 text-center space-y-2 text-slate-500">
                    <Plus className="w-6 h-6 mx-auto text-slate-400" />
                    <p>
                      Click &ldquo;Click-to-Place New Room Hotspot&rdquo; and
                      click on the floor plan to add a room.
                    </p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
