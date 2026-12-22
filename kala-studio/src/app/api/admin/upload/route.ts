import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  detectImageExtensionFromMagicBytes,
  verifySameOrigin,
} from '@/lib/security';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB strict cap

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No image selected.' }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Image must be smaller than 5 MB.' },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const verifiedExt = detectImageExtensionFromMagicBytes(buffer);
    if (!verifiedExt) {
      return NextResponse.json(
        {
          error:
            'Unsupported or unsafe file format. Only genuine JPG, PNG, WebP, or AVIF images are permitted (SVG/HTML blocked).',
        },
        { status: 415 }
      );
    }

    const randomHex = crypto.randomBytes(8).toString('hex');
    const fileName = `kala-${Date.now()}-${randomHex}.${verifiedExt}`;
    const uploadDir = path.join(process.cwd(), 'public', 'images', 'uploads');
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, fileName), buffer);

    return NextResponse.json({
      ok: true,
      url: `/images/uploads/${fileName}`,
    });
  } catch {
    return NextResponse.json({ error: 'Upload failed.' }, { status: 400 });
  }
}
