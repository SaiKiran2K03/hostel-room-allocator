import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError, apiSuccess, apiNotFound, validateFloor } from '@/lib/api-utils';
import { getPreference, createPreference, getSystemLock } from '@/lib/db-helpers';

export async function GET(req: NextRequest) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    return apiUnauthorized();
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return apiUnauthorized();
  }

  try {
    console.log('[api/preferences] GET - fetching preference for roll_no:', decoded.roll_no);
    const preference = await getPreference(decoded.roll_no);
    console.log('[api/preferences] GET - preference data:', preference);
    const response = preference ? { preferred_floor: preference.preferred_floor } : null;
    console.log('[api/preferences] GET - returning:', response);
    return apiSuccess(response);
  } catch (error) {
    console.error('[api/preferences] GET - Error fetching preference:', error);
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
    console.log('[api/preferences] POST - creating preference for roll_no:', decoded.roll_no);
    const locked = await getSystemLock();
    if (locked) {
      console.log('[api/preferences] POST - system is locked');
      return apiValidationError('Submissions are locked. No changes allowed.');
    }

    const body = await req.json();
    const { preferred_floor } = body;
    console.log('[api/preferences] POST - preferred_floor:', preferred_floor);

    if (!validateFloor(preferred_floor)) {
      console.log('[api/preferences] POST - invalid floor:', preferred_floor);
      return apiValidationError('Invalid floor preference. Must be B (Basement) or U (Upper).');
    }

    // Check if preference already exists
    console.log('[api/preferences] POST - checking if preference exists');
    const existing = await getPreference(decoded.roll_no);
    if (existing) {
      console.log('[api/preferences] POST - preference already exists for', decoded.roll_no);
      return apiValidationError('Floor preference already submitted. Cannot be changed.');
    }

    console.log('[api/preferences] POST - creating new preference');
    const preference = await createPreference(decoded.roll_no, preferred_floor);
    console.log('[api/preferences] POST - preference created:', preference);
    return apiSuccess({ success: true, preferred_floor: preference.preferred_floor }, 201);
  } catch (error) {
    console.error('[api/preferences] POST - Error creating preference:', error);
    throw error;
  }
}
