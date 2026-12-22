import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'kala_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const CREDS_PATH = path.join(process.cwd(), 'data', 'admin-credentials.json');

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be set and at least 32 characters long.');
  }
  return secret;
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

interface StoredCredentials {
  email: string;
  passwordHash: string;
}

/** Credentials saved from the admin "Store Profile" page override the .env.local values. */
function readStoredCredentials(): StoredCredentials | null {
  try {
    const raw = fs.readFileSync(CREDS_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoredCredentials;
    if (parsed.email && parsed.passwordHash && parsed.passwordHash.includes(':')) {
      return parsed;
    }
  } catch {
    // no override file
  }
  return null;
}

export function getEffectiveAdminEmail(): string {
  const stored = readStoredCredentials();
  if (stored) return stored.email.trim().toLowerCase();
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function saveAdminCredentials(email: string, passwordHash: string): void {
  fs.mkdirSync(path.dirname(CREDS_PATH), { recursive: true });
  const tmp = `${CREDS_PATH}.tmp`;
  fs.writeFileSync(
    tmp,
    JSON.stringify({ email: email.trim().toLowerCase(), passwordHash }, null, 2),
    'utf8'
  );
  fs.renameSync(tmp, CREDS_PATH);
}

export function getEffectivePasswordHash(): string {
  const stored = readStoredCredentials();
  if (stored) return stored.passwordHash;
  return (process.env.ADMIN_PASSWORD_HASH || '').trim();
}

export function verifyAdminCredentials(inputEmail: string, inputPassword: string): boolean {
  const configuredEmail = getEffectiveAdminEmail();
  const configuredHash = getEffectivePasswordHash();
  const configuredPlain = process.env.ADMIN_PASSWORD || '';

  if (!configuredEmail || (!configuredHash && !configuredPlain)) {
    return false;
  }

  const emailMatches = timingSafeStringMatch(inputEmail.trim().toLowerCase(), configuredEmail);

  let passwordMatches = false;
  if (configuredHash && configuredHash.includes(':')) {
    const [salt, expectedHex] = configuredHash.split(':');
    if (salt && expectedHex) {
      const derived = crypto.scryptSync(inputPassword, salt, 64);
      const expectedBuf = Buffer.from(expectedHex, 'hex');
      if (derived.length === expectedBuf.length) {
        passwordMatches = crypto.timingSafeEqual(derived, expectedBuf);
      }
    }
  } else if (configuredPlain) {
    passwordMatches = timingSafeStringMatch(inputPassword, configuredPlain);
  }

  return emailMatches && passwordMatches;
}

export function createSessionToken(email: string): string {
  const now = Date.now();
  const payload = JSON.stringify({
    sub: email.toLowerCase(),
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomBytes(16).toString('hex'),
  });
  const encoded = Buffer.from(payload).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token?: string): { valid: boolean; email?: string } {
  if (!token || !token.includes('.')) return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [encoded, sig] = parts;
  if (!encoded || !sig) return { valid: false };

  let expectedSig: string;
  try {
    expectedSig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  } catch {
    return { valid: false };
  }

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub: string;
      exp: number;
    };
    if (!parsed.sub || Date.now() > parsed.exp || parsed.sub !== getEffectiveAdminEmail()) {
      return { valid: false };
    }
    return { valid: true, email: parsed.sub };
  } catch {
    return { valid: false };
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token).valid;
}
