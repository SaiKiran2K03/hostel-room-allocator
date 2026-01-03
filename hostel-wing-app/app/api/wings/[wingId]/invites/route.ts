import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError } from '@/lib/api-utils';

// Invites table has been removed from the schema. This endpoint is kept for
// compatibility but now returns a validation error directing clients to use
// the `wing_code` field when creating a wing or updating it via the wings API.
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

  return apiValidationError('Invites are no longer supported. Provide a unique 4-digit `wing_code` when creating a wing.');
}
