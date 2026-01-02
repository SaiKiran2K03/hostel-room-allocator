import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET!;

// Response helpers
export function apiSuccess(data: any, status = 200) {
  return NextResponse.json(data, { status });
}

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function apiValidationError(message: string) {
  return apiError(message, 400);
}

export function apiNotFound(message = 'Not found') {
  return apiError(message, 404);
}

export function apiUnauthorized(message = 'Unauthorized') {
  return apiError(message, 401);
}

export function apiForbidden(message = 'Forbidden') {
  return apiError(message, 403);
}

export function apiServerError(message = 'Internal server error') {
  return apiError(message, 500);
}

// Auth helpers
export function extractTokenFromRequest(req: NextRequest): string | null {
  const token = req.cookies.get('session')?.value;
  return token || null;
}

export function verifyToken(token: string): { roll_no: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { roll_no: string };
    return decoded;
  } catch {
    return null;
  }
}

export function createToken(roll_no: string): string {
  return jwt.sign({ roll_no }, JWT_SECRET, { expiresIn: '7d' });
}

// Request body parser
export async function parseJSON(req: Request) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

// Validation helpers
export function validateEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

export function validateRollNo(roll_no: string): boolean {
  return typeof roll_no === 'string' && roll_no.trim().length > 0;
}

export function validateFloor(floor: string): boolean {
  return floor === 'B' || floor === 'U';
}

export function validateWingName(name: string): boolean {
  return typeof name === 'string' && name.trim().length > 0 && name.trim().length <= 100;
}

// Error wrapper for API routes
export async function withErrorHandling(
  handler: (req: NextRequest) => Promise<NextResponse>
) {
  return async (req: NextRequest) => {
    try {
      return await handler(req);
    } catch (error) {
      console.error('API Error:', error);
      return apiServerError();
    }
  };
}
