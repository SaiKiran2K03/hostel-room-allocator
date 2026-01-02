import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiSuccess, apiNotFound } from '@/lib/api-utils';
import { getStudent } from '@/lib/db-helpers';

export async function GET(req: NextRequest, { params }: { params: Promise<{ rollNo: string }> }) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    return apiUnauthorized();
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return apiUnauthorized();
  }

  try {
    const { rollNo } = await params;
    console.log('[api/students] fetching student:', rollNo, 'requested by:', decoded.roll_no);

    // Students can only view their own data
    if (decoded.roll_no !== rollNo) {
      console.log('[api/students] access denied: requesting user roll_no mismatch');
      return apiUnauthorized();
    }

    const student = await getStudent(rollNo);
    console.log('[api/students] student data from db:', student ? { roll_no: student.roll_no, room_no: student.room_no, floor: student.floor } : 'null');
    
    if (!student) {
      console.log('[api/students] student not found');
      return apiNotFound('Student not found');
    }

    const response = {
      roll_no: student.roll_no,
      name: student.name,
      email: student.email || null,
      current_room: student.room_no || null,
      current_floor: student.floor || null,
    };
    console.log('[api/students] returning student data:', response);
    return apiSuccess(response);
  } catch (error) {
    console.error('[api/students] error fetching student:', error);
    throw error;
  }
}
