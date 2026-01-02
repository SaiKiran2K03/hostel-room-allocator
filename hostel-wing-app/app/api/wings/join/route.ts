import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError, apiSuccess, apiNotFound } from '@/lib/api-utils';
import { getWing, getWingMembers, getSystemLock, getPreference, getInviteByToken, markInviteUsed, addWingMember } from '@/lib/db-helpers';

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
    const locked = await getSystemLock();
    if (locked) {
      return apiValidationError('Submissions are locked. Cannot join wings.');
    }

    const body = await req.json();
    const { token: inviteToken } = body;

    if (!inviteToken || typeof inviteToken !== 'string') {
      return apiValidationError('Invalid invite token');
    }

    // Find and validate invite
    const invite = await getInviteByToken(inviteToken);
    if (!invite) {
      return apiValidationError('Invalid or already used invite token');
    }

    const wing = await getWing(invite.wing_id);
    if (!wing) {
      return apiNotFound('Wing not found');
    }

    // Get student's preference
    const studentPreference = await getPreference(decoded.roll_no);
    if (!studentPreference) {
      return apiValidationError('Please set your floor preference first');
    }

    // Check floor preference matches
    if (studentPreference.preferred_floor !== wing.preferred_floor) {
      return apiValidationError('Your floor preference does not match this wing');
    }

    // Check if student already in wing
    const members = await getWingMembers(invite.wing_id);
    if (members.includes(decoded.roll_no)) {
      return apiValidationError('You are already a member of this wing');
    }

    // Add student to wing
    await addWingMember(invite.wing_id, decoded.roll_no);

    // Mark invite as used
    await markInviteUsed(inviteToken);

    return apiSuccess({
      success: true,
      message: 'Successfully joined wing',
      wing_id: wing.id,
      wing_name: wing.name
    });
  } catch (error) {
    console.error('Error joining wing:', error);
    throw error;
  }
}
