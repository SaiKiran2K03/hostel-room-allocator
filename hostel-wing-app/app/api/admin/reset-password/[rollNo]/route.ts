import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError, apiSuccess, apiNotFound } from '@/lib/api-utils';
import { isAdmin, resetUserPassword } from '@/lib/db-helpers';

export async function POST(req: NextRequest, { params }: { params: Promise<{ rollNo: string }> }) {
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

    // Check if user is admin
    const admin = await isAdmin(decoded.roll_no);
    if (!admin) {
      return apiUnauthorized();
    }

    // Generate random 6-digit password
    const newPassword = Math.floor(100000 + Math.random() * 900000).toString();
    const passwordHash = await bcrypt.hash(newPassword, 10);

    const user = await resetUserPassword(rollNo, passwordHash);
    if (!user) {
      return apiNotFound('User not found');
    }

    return apiSuccess({
      success: true,
      message: 'Password reset successfully',
      temporary_password: newPassword,
      note: 'Share this password with the student securely'
    });
  } catch (error) {
    console.error('Error resetting password:', error);
    throw error;
  }
}
