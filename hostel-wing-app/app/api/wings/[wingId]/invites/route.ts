import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import crypto from 'crypto';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError, apiSuccess, apiNotFound, apiError } from '@/lib/api-utils';
import { getWing, getWingMembers, createInvite, getSystemLock } from '@/lib/db-helpers';

export async function POST(req: NextRequest, { params }: { params: Promise<{ wingId: string }> }) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    console.log('[api/wings/invites] POST - no token');
    return apiUnauthorized();
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    console.log('[api/wings/invites] POST - token verification failed');
    return apiUnauthorized();
  }

  try {
    const { wingId } = await params;
    console.log('[api/wings/invites] POST - generating invite for wingId:', wingId, 'requester:', decoded.roll_no);

    const locked = await getSystemLock();
    if (locked) {
      console.log('[api/wings/invites] POST - system is locked');
      return apiValidationError('Submissions are locked. No invites can be generated.');
    }

    const wing = await getWing(wingId);
    if (!wing) {
      console.log('[api/wings/invites] POST - wing not found:', wingId);
      return apiNotFound('Wing not found');
    }

    console.log('[api/wings/invites] POST - wing creator_roll_no (created_by):', wing.created_by);
    // Only wing creator can generate invites
    if (wing.created_by !== decoded.roll_no) {
      console.log('[api/wings/invites] POST - unauthorized: requester is not wing creator');
      return apiUnauthorized();
    }

    // Generate a random token (6 alphanumeric characters + 26 random hex)
    const randomSuffix = crypto.randomBytes(13).toString('hex');
    const tokenToShare = `${wingId.slice(0, 6)}-${randomSuffix}`;
    console.log('[api/wings/invites] POST - generated token:', tokenToShare);

    const invite = await createInvite(wingId, tokenToShare);
    console.log('[api/wings/invites] POST - invite created:', invite);

    return apiSuccess(
      {
        success: true,
        token: tokenToShare,
        wing_id: wingId,
        invite_id: invite.id
      },
      201
    );
  } catch (error) {
    console.error('[api/wings/invites] POST - Error generating invite:', error);
    return apiError('Error generating invite token', 500);
  }
}
