import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { floorCreateSchema } from "@/lib/validation";
import { createApartmentFloor } from "@/lib/data-service";

export async function POST(req: NextRequest) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = floorCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid floor payload" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const floor = await createApartmentFloor({
      ...d,
      label: sanitizeText(d.label),
    });
    return NextResponse.json({ floor }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create floor" },
      { status: 500 }
    );
  }
}
