import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/auth';
import { updateSettings } from '@/lib/db';
import { isSafeHttpOrRelativeUrl, verifySameOrigin } from '@/lib/security';
import { StoreSettings } from '@/lib/types';

export async function PUT(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as StoreSettings;

    const urlsToCheck = [
      body.hero?.image,
      body.hero?.ctaHref,
      body.announcement?.linkHref,
      body.brandStoryBlock?.image,
      body.brandStoryBlock?.ctaHref,
      body.pages?.ourStory?.heroImage,
      ...(body.silhouettes || []).map((s) => s.image),
    ];

    for (const u of urlsToCheck) {
      if (u && !isSafeHttpOrRelativeUrl(u)) {
        return NextResponse.json(
          { error: 'Unsafe image or link URL detected. Only http(s) or local / paths are allowed.' },
          { status: 400 }
        );
      }
    }

    const updated = await updateSettings(body);
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, settings: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save settings' },
      { status: 400 }
    );
  }
}
