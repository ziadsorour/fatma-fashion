import { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'fatma-dev-secret';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export async function getAuthUser(request: NextRequest): Promise<AuthUser | null> {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET));
    return payload as unknown as AuthUser;
  } catch {
    return null;
  }
}

export async function requireAdmin(request: NextRequest): Promise<AuthUser> {
  const user = await getAuthUser(request);
  if (!user || !['admin', 'manager', 'owner'].includes(user.role)) {
    throw new Error('Unauthorized');
  }
  return user;
}

export async function requireRole(request: NextRequest, roles: string[]): Promise<AuthUser> {
  const user = await getAuthUser(request);
  if (!user || !roles.includes(user.role)) {
    throw new Error('Unauthorized');
  }
  return user;
}
