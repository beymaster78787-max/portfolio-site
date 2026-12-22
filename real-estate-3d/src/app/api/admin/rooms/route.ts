import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { unitRoomCreateSchema } from "@/lib/validation";
import { createUnitRoom } from "@/lib/data-service";

export async function POST(req: NextRequest) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = unitRoomCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid room payload" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const room = await createUnitRoom({
      ...d,
      unitNumber: sanitizeText(d.unitNumber),
      roomName: sanitizeText(d.roomName),
      dimensions: sanitizeText(d.dimensions),
      description: sanitizeText(d.description),
    });
    return NextResponse.json({ room }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create room" },
      { status: 500 }
    );
  }
}
