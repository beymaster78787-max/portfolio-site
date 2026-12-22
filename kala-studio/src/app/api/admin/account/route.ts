import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getEffectiveAdminEmail,
  hashPassword,
  isAdminAuthenticated,
  saveAdminCredentials,
  getEffectivePasswordHash,
  verifyAdminCredentials,
} from '@/lib/auth';
import {
  checkRateLimit,
  getClientIp,
  validateEmail,
  verifySameOrigin,
} from '@/lib/security';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ email: getEffectiveAdminEmail() });
}

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`admin_account:${ip}`, 6, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as {
      currentPassword?: string;
      newEmail?: string;
      newPassword?: string;
    };

    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const currentEmail = getEffectiveAdminEmail();
    if (!currentPassword || !verifyAdminCredentials(currentEmail, currentPassword)) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });
    }

    const newEmail = (body.newEmail || '').trim().toLowerCase();
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!newEmail && !newPassword) {
      return NextResponse.json({ error: 'Enter a new email or a new password.' }, { status: 400 });
    }
    if (newEmail && !validateEmail(newEmail)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }
    if (newPassword) {
      if (
        newPassword.length < 8 ||
        newPassword.length > 128 ||
        !/[A-Za-z]/.test(newPassword) ||
        !/\d/.test(newPassword)
      ) {
        return NextResponse.json(
          { error: 'New password must be 8+ characters and include a letter and a number.' },
          { status: 400 }
        );
      }
    }

    const finalEmail = newEmail || currentEmail;
    const finalHash = newPassword ? hashPassword(newPassword) : getEffectivePasswordHash();
    if (!finalHash || !finalHash.includes(':')) {
      return NextResponse.json(
        { error: 'Please set a new password to complete this change.' },
        { status: 400 }
      );
    }

    saveAdminCredentials(finalEmail, finalHash);

    const res = NextResponse.json({ ok: true, email: finalEmail });
    res.cookies.set(ADMIN_COOKIE_NAME, createSessionToken(finalEmail), {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Unable to update account.' }, { status: 400 });
  }
}
