import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError, apiSuccess, apiNotFound } from '@/lib/api-utils';
import { isAdmin } from '@/lib/db-helpers';
import { supabase } from '@/lib/supabase';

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
      console.log('[admin/allocate-room] user', decoded.roll_no, 'is not admin');
      return apiUnauthorized();
    }

    const { roll_no, current_room, current_floor } = await req.json();

    if (!roll_no || !current_room || !current_floor) {
      return apiValidationError('roll_no, current_room, and current_floor are required');
    }

    if (!['B', 'U'].includes(current_floor)) {
      return apiValidationError('current_floor must be B or U');
    }

    console.log('[admin/allocate-room] allocating room', current_room, 'floor', current_floor, 'to', roll_no);

    const { error } = await supabase
      .from('students')
      .update({ current_room, current_floor, updated_at: new Date().toISOString() })
      .eq('roll_no', roll_no);

    if (error) {
      console.error('[admin/allocate-room] update error:', error);
      throw error;
    }

    console.log('[admin/allocate-room] successfully allocated room to', roll_no);

    return apiSuccess({
      success: true,
      message: `Room ${current_room} (Floor ${current_floor}) allocated to ${roll_no}`,
      roll_no,
      current_room,
      current_floor,
    });
  } catch (error) {
    console.error('[admin/allocate-room] error:', error);
    throw error;
  }
}
