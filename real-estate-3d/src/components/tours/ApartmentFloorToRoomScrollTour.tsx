"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  Compass,
  Maximize2,
} from "lucide-react";
import { ApartmentFloorDTO, UnitRoomDTO } from "@/lib/types";
import {
  statusColorClasses,
  statusDotColor,
  statusLabel,
} from "@/lib/format";

interface ApartmentFloorToRoomScrollTourProps {
  propertySlug: string;
  propertyTitle: string;
  cutawayImageUrl: string;
  fallbackVideoUrl?: string | null;
  floors: ApartmentFloorDTO[];
}

export function ApartmentFloorToRoomScrollTour({
  propertySlug,
  propertyTitle,
  cutawayImageUrl,
  fallbackVideoUrl,
  floors,
}: ApartmentFloorToRoomScrollTourProps) {
  const router = useRouter();
  const sortedFloors = [...floors].sort(
    (a, b) => b.floorNumber - a.floorNumber
  );

  // 4-Step Flow State: "BUILDING" -> "FLOOR" -> "ROOM_VIDEO" -> redirects to /properties/[slug]?floor=...&room=...
  const [step, setStep] = useState<"BUILDING" | "FLOOR" | "ROOM_VIDEO">(
    "BUILDING"
  );
  const [hoveredFloorId, setHoveredFloorId] = useState<string | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<ApartmentFloorDTO | null>(
    sortedFloors.find((f) => f.floorNumber === 4) ?? sortedFloors[0] ?? null
  );
  const [selectedRoom, setSelectedRoom] = useState<UnitRoomDTO | null>(null);

  const handleSelectFloor = (fl: ApartmentFloorDTO) => {
    setSelectedFloor(fl);
    setStep("FLOOR");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectRoom = (rm: UnitRoomDTO) => {
    setSelectedRoom(rm);
    setStep("ROOM_VIDEO");
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const navigateToCustomPageWithSelection = (
    fl: ApartmentFloorDTO,
    rm: UnitRoomDTO
  ) => {
    router.push(
      `/properties/${propertySlug}?floor=${fl.floorNumber}&room=${encodeURIComponent(
        rm.roomName
      )}`
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#040812] text-white">
      <AnimatePresence mode="wait">
        {/* STEP 1: FULL APARTMENT FRONT CUTAWAY VIEW WITH VISIBLE CLICKABLE FLOORS */}
        {step === "BUILDING" && (
          <motion.div
            key="step-building"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative min-h-[calc(100vh-4rem)] w-full flex flex-col justify-between p-4 sm:p-6"
          >
            <div className="max-w-7xl mx-auto w-full flex flex-wrap items-center justify-between gap-3 z-20">
              <div className="flex items-center gap-3">
                <Link
                  href={`/properties/${propertySlug}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Custom Page
                </Link>
                <div>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[#E5B35C] font-bold block">
                    Step 1 of 3 · Select a Story
                  </span>
                  <h1 className="text-base sm:text-xl font-extrabold">
                    {propertyTitle} — Click Any Floor on the Cutaway Facade
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-4 text-[11px] font-bold bg-slate-950/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />{" "}
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />{" "}
                  Reserved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Sold
                </span>
              </div>
            </div>

            {/* Edge-to-Edge Full Cutaway Apartment Building Visual */}
            <div className="relative flex-1 my-4 w-full max-w-6xl mx-auto rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-slate-950 min-h-[480px] sm:min-h-[580px]">
              <img
                src={cutawayImageUrl}
                alt={`${propertyTitle} Cutaway Building Elevation`}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/30 pointer-events-none" />

              {sortedFloors.map((fl) => {
                const coords =
                  fl.floorBandCoordsJson || fl.exteriorBandCoordsJson;
                const isHovered = hoveredFloorId === fl.id;
                const availableUnits = fl.rooms.filter(
                  (r) => r.status === "available"
                ).length;

                return (
                  <button
                    key={fl.id}
                    type="button"
                    onMouseEnter={() => setHoveredFloorId(fl.id)}
                    onMouseLeave={() => setHoveredFloorId(null)}
                    onFocus={() => setHoveredFloorId(fl.id)}
                    onClick={() => handleSelectFloor(fl)}
                    style={{
                      top: `${coords.topPercent}%`,
                      height: `${coords.heightPercent}%`,
                      left: `${coords.leftPercent}%`,
                      width: `${coords.widthPercent}%`,
                    }}
                    className={`absolute rounded-xl transition-all duration-200 flex items-center justify-between px-4 ${
                      isHovered
                        ? "bg-[#C8923A]/28 border-2 border-[#F5D38E] shadow-[0_0_35px_rgba(229,179,92,0.45)] z-20"
                        : "bg-white/[0.03] hover:bg-white/10 border border-white/25 z-10"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-950/85 backdrop-blur-md border border-white/15 text-xs font-extrabold text-white shadow-md">
                      <span
                        className={`w-2 h-2 rounded-full ${statusDotColor(
                          fl.status
                        )}`}
                      />
                      Floor {fl.floorNumber}
                    </span>

                    {/* Clean Floating Availability Badge on Hover */}
                    <span
                      className={`px-3.5 py-1.5 rounded-xl bg-slate-950/92 backdrop-blur-md border border-[#C8923A] text-xs font-bold text-[#F3CA7E] shadow-xl transition-all ${
                        isHovered
                          ? "opacity-100 translate-x-0"
                          : "opacity-80 sm:opacity-0 sm:translate-x-2"
                      }`}
                    >
                      Floor {fl.floorNumber} · {availableUnits} Available Spaces →
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-center text-xs text-slate-400">
              Hover any story on the transparent facade to inspect availability,
              then click to enter that floor
            </p>
          </motion.div>
        )}

        {/* STEP 2: CLICK FLOOR -> DETAILED FLOOR VIEW WITH ROOM HOTSPOTS */}
        {step === "FLOOR" && selectedFloor && (
          <motion.div
            key={`step-floor-${selectedFloor.id}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="min-h-[calc(100vh-4rem)] max-w-6xl mx-auto w-full p-4 sm:p-8 flex flex-col justify-between space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep("BUILDING")}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-extrabold text-white transition"
              >
                <ArrowLeft className="w-4 h-4 text-[#E5B35C]" />
                ← Back to Building
              </button>

              <div className="text-center">
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#E5B35C] font-bold block">
                  Step 2 of 3 · Select a Room to Enter Walkthrough
                </span>
                <h2 className="text-lg sm:text-2xl font-extrabold">
                  {selectedFloor.label}
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                {sortedFloors.map((fl) => (
                  <button
                    key={fl.id}
                    type="button"
                    onClick={() => setSelectedFloor(fl)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                      fl.id === selectedFloor.id
                        ? "bg-[#C8923A] text-slate-950 border-[#C8923A]"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    F{fl.floorNumber}
                  </button>
                ))}
              </div>
            </div>

            {/* Detailed Floor Layout Image with Clickable Status-Colored Room Hotspots */}
            <div className="relative w-full aspect-[16/10] rounded-3xl overflow-hidden border border-white/15 bg-slate-900 shadow-2xl">
              <img
                src={selectedFloor.floorPlanImageUrl}
                alt={selectedFloor.label}
                className="w-full h-full object-cover"
              />

              {selectedFloor.rooms.map((rm) => {
                const coords = rm.roomHotspotCoordsJson || {
                  xPercent: rm.xPercent,
                  yPercent: rm.yPercent,
                };
                const pinColor =
                  rm.status === "available"
                    ? "bg-emerald-600 hover:bg-emerald-500 border-emerald-200 text-white"
                    : rm.status === "reserved"
                    ? "bg-amber-400 hover:bg-amber-300 border-amber-100 text-slate-950"
                    : "bg-rose-600 hover:bg-rose-500 border-rose-200 text-white";

                return (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => handleSelectRoom(rm)}
                    style={{
                      left: `${coords.xPercent}%`,
                      top: `${coords.yPercent}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-4 py-2 rounded-full border-2 text-xs font-extrabold shadow-2xl transition-transform hover:scale-110 flex items-center gap-2 ${pinColor}`}
                  >
                    <span>{rm.roomName}</span>
                    <span className="text-[10px] opacity-85">
                      ({rm.dimensions})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quick Room Cards Below Floor Layout */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {selectedFloor.rooms.map((rm) => (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => handleSelectRoom(rm)}
                  className="p-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-[#C8923A] text-left transition space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-white">
                      {rm.roomName}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${statusDotColor(
                        rm.status
                      )}`}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {rm.dimensions} · {rm.facing}
                  </p>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* STEP 3 & STEP 4: SCROLL-DRIVEN ROOM VIDEO -> COMPLETION NAVIGATES TO CUSTOM PAGE */}
        {step === "ROOM_VIDEO" && selectedFloor && selectedRoom && (
          <RoomScrollVideoStep
            key={`step-room-${selectedRoom.id}`}
            floor={selectedFloor}
            room={selectedRoom}
            fallbackVideoUrl={fallbackVideoUrl}
            onBackToFloor={() => setStep("FLOOR")}
            onComplete={() =>
              navigateToCustomPageWithSelection(selectedFloor, selectedRoom)
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function RoomScrollVideoStep({
  floor,
  room,
  fallbackVideoUrl,
  onBackToFloor,
  onComplete,
}: {
  floor: ApartmentFloorDTO;
  room: UnitRoomDTO;
  fallbackVideoUrl?: string | null;
  onBackToFloor: () => void;
  onComplete: () => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const targetTimeRef = useRef<number>(0);
  const completedOnceRef = useRef<boolean>(false);

  const [blobSrc, setBlobSrc] = useState<string | null>(null);
  const [progressPct, setProgressPct] = useState<number>(0);

  const videoUrl =
    room.roomScrollVideoUrl ||
    room.scrollTourVideoUrl ||
    fallbackVideoUrl ||
    "/media/aurelia-showcase.mp4";

  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;
    fetch(videoUrl)
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => {
        if (!active || !b) return;
        objUrl = URL.createObjectURL(b);
        setBlobSrc(objUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const vid = videoRef.current;
      if (vid && vid.readyState >= 2 && Number.isFinite(vid.duration) && vid.duration > 0) {
        const diff = targetTimeRef.current - vid.currentTime;
        if (Math.abs(diff) > 0.02) {
          vid.currentTime += diff * 0.28;
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    setProgressPct(Math.round(clamped * 100));

    const vid = videoRef.current;
    if (vid && Number.isFinite(vid.duration) && vid.duration > 0) {
      targetTimeRef.current = clamped * Math.max(0, vid.duration - 0.06);
    }

    // Step 4: When scrolling reaches the end of the room video (~98%), smoothly navigate to custom property page
    if (clamped >= 0.985 && !completedOnceRef.current) {
      completedOnceRef.current = true;
      setTimeout(() => {
        onComplete();
      }, 320);
    }
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      ref={trackRef}
      className="relative h-[280vh] w-full bg-[#040812]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between p-4 sm:p-8">
        <video
          ref={videoRef}
          src={blobSrc || videoUrl}
          muted
          playsInline
          preload="auto"
          poster={room.scrollTourMediaUrl}
          className="absolute inset-0 w-full h-full object-cover z-0"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040812]/90 via-transparent to-[#040812]/60 z-10 pointer-events-none" />

        {/* Top Bar */}
        <div className="relative z-20 pt-14 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToFloor}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950/80 hover:bg-slate-900 backdrop-blur-md border border-white/15 text-xs font-bold text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#E5B35C]" />
            ← Back to Floor {floor.floorNumber} Layout
          </button>

          <button
            type="button"
            onClick={onComplete}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 text-xs font-extrabold shadow-lg transition"
          >
            <span>View Full Details</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Subtle Room Details & Scroll Progress Overlay */}
        <div className="relative z-20 max-w-3xl mx-auto w-full space-y-4 pb-4">
          <div className="rounded-2xl bg-slate-950/80 backdrop-blur-xl border border-white/15 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-300">
                <span className="text-[#E5B35C] font-bold">
                  Floor {floor.floorNumber} · {room.unitNumber}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Maximize2 className="w-3.5 h-3.5 text-[#E5B35C]" />
                  {room.dimensions} ({room.areaSqFt} sq.ft.)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-[#E5B35C]" />
                  {room.facing} Facing
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                {room.roomName}
              </h2>
            </div>

            <span
              className={`self-start sm:self-center px-3 py-1 rounded-lg text-xs font-bold border bg-white/95 ${statusColorClasses(
                room.status
              )}`}
            >
              {statusLabel(room.status)}
            </span>
          </div>

          <div className="space-y-1.5 text-center">
            <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-[#C8923A] to-[#F5D38E] transition-all duration-75"
              />
            </div>
            <p className="text-[11px] text-slate-300 inline-flex items-center gap-1.5">
              <span>
                {progressPct >= 95
                  ? "Opening Custom Property Page with your selection..."
                  : `Scroll down to walk through ${room.roomName} (${progressPct}%)`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#E5B35C]" />
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
