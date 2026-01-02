import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiSuccess } from '@/lib/api-utils';
import { getStudent } from '@/lib/db-helpers';

export async function GET(req: NextRequest) {
  // Debug: show incoming cookies
  try {
    const cookieHeader = req.headers.get('cookie') || '<none>';
    console.log('[api/auth/me] incoming cookie header:', cookieHeader);
  } catch (e) {
    console.warn('[api/auth/me] could not read cookie header', e);
  }

  const token = extractTokenFromRequest(req);
  console.log('[api/auth/me] extracted token:', token ? token.slice(0, 16) + '...' : '<none>');
  
  if (!token) {
    console.log('[api/auth/me] no token found, returning 401');
    return apiUnauthorized();
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    console.log('[api/auth/me] token verification failed, returning 401');
    return apiUnauthorized();
  }

  console.log('[api/auth/me] token verified for roll_no:', decoded.roll_no);

  try {
    const student = await getStudent(decoded.roll_no);
    console.log('[api/auth/me] fetched student:', student ? student.roll_no : 'null');
    if (!student) {
      console.log('[api/auth/me] student not found, returning 401');
      return apiUnauthorized();
    }

    const response = {
      roll_no: student.roll_no,
      name: student.name,
      email: student.email,
    };
    console.log('[api/auth/me] returning user data:', response);
    return apiSuccess(response);
  } catch (error) {
    console.error('[api/auth/me] error fetching user:', error);
    return apiUnauthorized();
  }
}
