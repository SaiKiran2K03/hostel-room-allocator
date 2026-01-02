import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { apiValidationError, apiUnauthorized, apiSuccess, createToken } from '@/lib/api-utils';
import { getStudent, getUser, createUser } from '@/lib/db-helpers';

export async function POST(req: Request) {
  const { roll_no, password } = await req.json();
  console.log('[api/auth/login] login attempt for roll_no:', roll_no);

  if (!roll_no || !password || !/^\d{6}$/.test(password)) {
    console.log('[api/auth/login] validation error: invalid input');
    return apiValidationError('Invalid input');
  }

  try {
    // check student exists
    console.log('[api/auth/login] checking if student exists:', roll_no);
    const student = await getStudent(roll_no);
    if (!student) {
      console.log('[api/auth/login] student not found:', roll_no);
      return apiUnauthorized('Invalid credentials');
    }
    console.log('[api/auth/login] student found:', student.roll_no);

    // check if user exists
    const user = await getUser(roll_no);
    let passwordHash = user?.password_hash;

    // first-time login → register
    if (!passwordHash) {
      passwordHash = await bcrypt.hash(password, 10);
      await createUser(roll_no, passwordHash);
    } else {
      const ok = await bcrypt.compare(password, passwordHash);
      if (!ok) {
        return apiUnauthorized('Invalid credentials');
      }
    }

    const token = createToken(roll_no);

    // Debug log: incoming request cookies and token info
    try {
      const incomingCookies = req.headers.get('cookie') || '<none>';
      console.log('[api/auth/login] incoming cookies:', incomingCookies);
    } catch (e) {
      console.warn('[api/auth/login] could not read incoming cookies', e);
    }

    const res = apiSuccess({ success: true });
    res.cookies.set('session', token, {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    console.log('[api/auth/login] set session cookie; token:', token ? token.slice(0, 16) + '...' : '<none>');

    return res;
  } catch (error) {
    console.error('Login error:', error);
    return apiUnauthorized('Invalid credentials');
  }
}
