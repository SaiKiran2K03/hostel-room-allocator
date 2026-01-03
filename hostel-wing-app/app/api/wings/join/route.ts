import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError, apiSuccess, apiNotFound } from '@/lib/api-utils';
import { getWing, getWingMembers, getSystemLock, getPreference, getInviteByToken, markInviteUsed, addWingMember, getWingByCode } from '@/lib/db-helpers';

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

    // Support two flows:
    // 1) legacy invite token (wing_invites) — if the table exists
    // 2) new 4-digit wing_code (user-entered) — fallback when invites table is missing
    let wing: any = null;
    let usedInviteToken: string | null = null;

    // If token looks like a 4-digit numeric code, try wing_code lookup first
    if (/^\d{4}$/.test(inviteToken)) {
      const code = Number(inviteToken);
      wing = await getWingByCode(code);
      if (!wing) {
        return apiValidationError('Invalid wing code');
      }
    } else {
      // Non-numeric token: try invite lookup, but be resilient if invites table is removed
      try {
        const invite = await getInviteByToken(inviteToken);
        if (!invite) {
          return apiValidationError('Invalid or already used invite token');
        }

        wing = await getWing(invite.wing_id);
        if (!wing) {
          return apiNotFound('Wing not found');
        }

        usedInviteToken = inviteToken;
      } catch (err: any) {
        console.error('getInviteByToken error:', err);
        // If invites table is missing (supabase/postgrest error), suggest using wing_code
        if (err && err.code === 'PGRST205') {
          return apiValidationError('Invite system not available. Use a 4-digit wing code to join.');
        }
        throw err;
      }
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
    const members = await getWingMembers(wing.id);
    if (members.includes(decoded.roll_no)) {
      return apiValidationError('You are already a member of this wing');
    }

    // Add student to wing
    await addWingMember(wing.id, decoded.roll_no);

    // If this was an invite-based join, mark invite used
    if (usedInviteToken) {
      await markInviteUsed(usedInviteToken);
    }

    return apiSuccess({
      success: true,
      message: 'Successfully joined wing',
      wing_id: wing.id,
      wing_name: wing.wing_name || wing.name
    });
  } catch (error) {
    console.error('Error joining wing:', error);
    throw error;
  }
}
