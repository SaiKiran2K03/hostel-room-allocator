import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiSuccess } from '@/lib/api-utils';
import { getSystemLock, setSystemLock, isAdmin } from '@/lib/db-helpers';

export async function GET(req: NextRequest) {
  try {
    const locked = await getSystemLock();
    return apiSuccess({ locked });
  } catch (error) {
    console.error('Error fetching lock status:', error);
    throw error;
  }
}

export async function POST(req: NextRequest) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    return apiUnauthorized();
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return apiUnauthorized();
  }

  try {
    // Check if user is admin
    const admin = await isAdmin(decoded.roll_no);
    if (!admin) {
      return apiUnauthorized();
    }

    const body = await req.json();
    const { locked } = body;

    if (typeof locked !== 'boolean') {
      return NextResponse.json({ error: 'Invalid locked value' }, { status: 400 });
    }

    await setSystemLock(locked);
    return apiSuccess({
      success: true,
      locked,
      message: locked ? 'Submissions locked' : 'Submissions unlocked'
    });
  } catch (error) {
    console.error('Error updating lock:', error);
    throw error;
  }
}
