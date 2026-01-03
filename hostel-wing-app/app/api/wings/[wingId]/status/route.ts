import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError, apiSuccess, apiNotFound } from '@/lib/api-utils';
import { getWing, updateWingStatus } from '@/lib/db-helpers';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ wingId: string }> }) {
  const token = extractTokenFromRequest(req);
  if (!token) return apiUnauthorized();

  const decoded = verifyToken(token);
  if (!decoded) return apiUnauthorized();

  try {
    const { wingId } = await params;
    const body = await req.json();
    const { status } = body;

    if (status !== 'OPEN' && status !== 'LOCKED') {
      return apiValidationError('Invalid status. Must be "OPEN" or "LOCKED".');
    }

    const wing = await getWing(wingId);
    if (!wing) return apiNotFound('Wing not found');

    // Only wing creator can change status
    if (wing.created_by !== decoded.roll_no) return apiUnauthorized('Only wing creator may change join status');

    const updated = await updateWingStatus(wingId, status);
    return apiSuccess({ success: true, wing_id: wingId, status: updated.status });
  } catch (err) {
    console.error('[api/wings/status] PATCH error:', err);
    return apiValidationError('Error updating status');
  }
}
