import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError, apiSuccess, apiNotFound } from '@/lib/api-utils';
import { isAdmin, removeWingMember, getWing } from '@/lib/db-helpers';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ wingId: string; rollNo: string }> }) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    return apiUnauthorized();
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return apiUnauthorized();
  }

  try {
    const { wingId, rollNo } = await params;

    // Check if user is admin
    const admin = await isAdmin(decoded.roll_no);
    if (!admin) {
      return apiUnauthorized();
    }

    const wing = await getWing(wingId);
    if (!wing) {
      return apiNotFound('Wing not found');
    }

    await removeWingMember(wingId, rollNo);

    return apiSuccess({
      success: true,
      message: `Student ${rollNo} removed from wing`,
      wing_id: wingId
    });
  } catch (error) {
    console.error('Error removing member:', error);
    throw error;
  }
}
