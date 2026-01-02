import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ success: true });
  res.cookies.set('session', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0, // expire immediately
  });
  return res;
}
