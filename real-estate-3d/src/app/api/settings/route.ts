import { NextRequest, NextResponse } from "next/server";
import {
  getSiteSettings,
  updateSiteSettings,
  patchHeroBannerSettings,
} from "@/lib/data-service";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { siteSettingsSchema, heroBannerPatchSchema } from "@/lib/validation";

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = siteSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid site settings" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const sanitizedContact = d.contactPageContent
      ? {
          ...d.contactPageContent,
          heroTitle: sanitizeText(d.contactPageContent.heroTitle),
          heroSubtitle: sanitizeText(d.contactPageContent.heroSubtitle),
          storyHeading: sanitizeText(d.contactPageContent.storyHeading),
          storyBody: sanitizeText(d.contactPageContent.storyBody),
          supportIntroHeading: sanitizeText(
            d.contactPageContent.supportIntroHeading
          ),
          supportIntroBody: sanitizeText(d.contactPageContent.supportIntroBody),
          mapPinLabel: sanitizeText(d.contactPageContent.mapPinLabel),
          faqHeading: sanitizeText(d.contactPageContent.faqHeading),
          faqSubheading: sanitizeText(d.contactPageContent.faqSubheading),
          faqs: d.contactPageContent.faqs.map((f) => ({
            id: sanitizeText(f.id),
            question: sanitizeText(f.question),
            answer: sanitizeText(f.answer),
          })),
          formHeading: sanitizeText(d.contactPageContent.formHeading),
          formSubheading: sanitizeText(d.contactPageContent.formSubheading),
          formCtaLabel: sanitizeText(d.contactPageContent.formCtaLabel),
          interestOptions: d.contactPageContent.interestOptions.map((opt) => ({
            value: sanitizeText(opt.value),
            label: sanitizeText(opt.label),
          })),
        }
      : undefined;

    const updated = await updateSiteSettings({
      ...d,
      companyName: sanitizeText(d.companyName),
      tagline: sanitizeText(d.tagline),
      officeAddress: sanitizeText(d.officeAddress),
      workingHours: sanitizeText(d.workingHours),
      bannerText: sanitizeText(d.bannerText),
      heroBannerTitle: sanitizeText(d.heroBannerTitle),
      heroBannerSubtitle: sanitizeText(d.heroBannerSubtitle),
      heroBannerCtaText: sanitizeText(d.heroBannerCtaText),
      ...(sanitizedContact ? { contactPageContent: sanitizedContact } : {}),
    });

    return NextResponse.json({ settings: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = heroBannerPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid banner settings" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await patchHeroBannerSettings({
      ...d,
      heroBannerTitle: sanitizeText(d.heroBannerTitle),
      heroBannerSubtitle: sanitizeText(d.heroBannerSubtitle),
      heroBannerCtaText: sanitizeText(d.heroBannerCtaText),
    });

    return NextResponse.json({ settings: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update hero banner" },
      { status: 500 }
    );
  }
}
