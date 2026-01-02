import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // allow login page and public api auth routes
  if (pathname.startsWith('/login') || pathname.startsWith('/api/auth')) {
    return NextResponse.next();
  }

  const token = req.cookies.get('session')?.value;

  if (!token) {
    console.log('[middleware] no session cookie for path:', pathname);
    return NextResponse.redirect(new URL('/login', req.url));
  }

  // Token exists and appears valid; JWT verification done server-side in API routes
  console.log('[middleware] session cookie present for path:', pathname);
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next|favicon.ico).*)'],
};
