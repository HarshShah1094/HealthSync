import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';

const DEFAULT_EXPIRY_SECONDS = 7 * 24 * 60 * 60; // 7 days

export type UserRole = 'patient' | 'doctor' | 'admin';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: UserRole | string;
  name?: string;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }
  return secret;
}

export function signJwt(
  payload: AuthTokenPayload,
  expiresInSeconds: number = DEFAULT_EXPIRY_SECONDS
): { token: string; maxAge: number } {
  const token = jwt.sign(payload, getJwtSecret(), { expiresIn: expiresInSeconds });
  return { token, maxAge: expiresInSeconds };
}

export function verifyJwt(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (typeof decoded === 'string' || !decoded) return null;
    return decoded as AuthTokenPayload;
  } catch {
    return null;
  }
}

export function readTokenFromRequest(req: Request): string | null {
  const auth = req.headers.get('authorization') || req.headers.get('Authorization');
  if (auth && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  const cookieHeader = req.headers.get('cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function requireAuth(
  req: Request,
  allowedRoles?: string[]
): { user: AuthTokenPayload; error?: never } | { user?: never; error: NextResponse } {
  const token = readTokenFromRequest(req);
  const user = token ? verifyJwt(token) : null;

  if (!user) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { user };
}