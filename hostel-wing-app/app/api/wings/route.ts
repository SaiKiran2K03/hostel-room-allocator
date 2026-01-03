import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { extractTokenFromRequest, verifyToken, apiUnauthorized, apiValidationError, apiSuccess, validateWingName } from '@/lib/api-utils';
import { getWingsByStudent, createWing, getWing, getSystemLock, getPreference, addWingMember, getWingByCode } from '@/lib/db-helpers';

export async function GET(req: NextRequest) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    console.log('[api/wings] GET - no token');
    return apiUnauthorized();
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    console.log('[api/wings] GET - token verification failed');
    return apiUnauthorized();
  }

  try {
    console.log('[api/wings] GET - fetching wings for roll_no:', decoded.roll_no);
    const wingsData = await getWingsByStudent(decoded.roll_no);
    console.log('[api/wings] GET - raw wings data:', wingsData);
    
    // Map database column names to API response names
    const wings = wingsData.map((w: any) => ({
      id: w.id,
      name: w.wing_name,
      creator_roll_no: w.created_by,
      preferred_floor: w.preferred_floor,
      wing_code: w.wing_code || null,
      status: w.status || 'OPEN'
    }));
    console.log('[api/wings] GET - mapped wings:', wings);
    return apiSuccess(wings);
  } catch (error) {
    console.error('[api/wings] GET - error:', error);
    throw error;
  }
}

export async function POST(req: NextRequest) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    console.log('[api/wings] POST - no token');
    return apiUnauthorized();
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    console.log('[api/wings] POST - token verification failed');
    return apiUnauthorized();
  }

  try {
    console.log('[api/wings] POST - wing creation request from roll_no:', decoded.roll_no);
    const locked = await getSystemLock();
    if (locked) {
      console.log('[api/wings] POST - system is locked');
      return apiValidationError('Submissions are locked. No new wings can be created.');
    }

    const body = await req.json();
    const { name, wing_code } = body;
    console.log('[api/wings] POST - wing name:', name);

    if (!validateWingName(name)) {
      console.log('[api/wings] POST - invalid wing name');
      return apiValidationError('Invalid wing name. Must be 1-100 characters.');
    }

    // Check if student already has a wing
    console.log('[api/wings] POST - checking if student already has a wing');
    const existing = await getWingsByStudent(decoded.roll_no);
    if (existing.length > 0) {
      console.log('[api/wings] POST - student already has', existing.length, 'wing(s)');
      return apiValidationError('You can only create one wing.');
    }

    // Get student's floor preference
    console.log('[api/wings] POST - fetching floor preference for roll_no:', decoded.roll_no);
    const preference = await getPreference(decoded.roll_no);
    if (!preference) {
      console.log('[api/wings] POST - no floor preference found');
      return apiValidationError('Please set your floor preference before creating a wing.');
    }
    console.log('[api/wings] POST - preferred floor:', preference.preferred_floor);

    let parsedCode: number | undefined = undefined;
    if (wing_code !== undefined) {
      parsedCode = Number(wing_code);
      if (!Number.isInteger(parsedCode) || parsedCode < 1000 || parsedCode > 9999) {
        console.log('[api/wings] POST - invalid wing_code provided:', wing_code);
        return apiValidationError('Invalid wing code. Must be a 4-digit number between 1000 and 9999.');
      }

      // Check uniqueness
      const existingByCode = await getWingByCode(parsedCode);
      if (existingByCode) {
        console.log('[api/wings] POST - wing_code already in use:', parsedCode);
        return apiValidationError('Wing code already in use. Choose a different 4-digit code.');
      }
    }

    console.log('[api/wings] POST - creating wing with name:', name);
    const wing = await createWing(name, decoded.roll_no, preference.preferred_floor, parsedCode);
    console.log('[api/wings] POST - wing created:', wing);
    
    // Auto-add creator to wing_members
    console.log('[api/wings] POST - adding creator to wing members');
    await addWingMember(wing.id, decoded.roll_no);
    console.log('[api/wings] POST - creator added to wing members');
    
    // Map database column names to API response names
    const response = {
      success: true,
      wing_id: wing.id,
      name: wing.wing_name,
      creator_roll_no: wing.created_by,
      preferred_floor: wing.preferred_floor,
      wing_code: wing.wing_code || null,
      status: wing.status || 'OPEN'
    };
    console.log('[api/wings] POST - returning:', response);
    return apiSuccess(response, 201);
  } catch (error) {
    console.error('[api/wings] POST - error:', error);
    throw error;
  }
}
