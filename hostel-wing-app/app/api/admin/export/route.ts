import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractTokenFromRequest, verifyToken, apiUnauthorized } from '@/lib/api-utils';
import { isAdmin, getAllStudents, getAllPreferences } from '@/lib/db-helpers';
import { supabase } from '@/lib/supabase';

export async function GET(req: NextRequest) {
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
      return apiUnauthorized();
    }

    const format = req.nextUrl.searchParams.get('format') || 'json';

    // Fetch data
    const students = await getAllStudents();
    const preferences = await getAllPreferences();

    // Fetch wings and members
    const { data: wings } = await supabase.from('wings').select('*');
    const { data: members } = await supabase.from('wing_members').select('*');

    // Build export data
    const exportData = {
      students: students.map(s => ({
        roll_no: s.roll_no,
        name: s.name,
        email: s.email,
        current_room: s.current_room,
        current_floor: s.current_floor
      })),
      preferences: preferences.map(p => ({
        roll_no: p.roll_no,
        preferred_floor: p.preferred_floor
      })),
      wings: wings?.map(w => ({
        id: w.id,
        name: w.name,
        creator_roll_no: w.creator_roll_no,
        preferred_floor: w.preferred_floor
      })) || [],
      wing_members: members?.map(m => ({
        wing_id: m.wing_id,
        roll_no: m.roll_no
      })) || []
    };

    if (format === 'csv') {
      return exportAsCSV(exportData);
    }

    return NextResponse.json(exportData);
  } catch (error) {
    console.error('Error exporting data:', error);
    throw error;
  }
}

function exportAsCSV(data: any) {
  let csv = '';

  // Students
  csv += 'STUDENTS\nRoll No,Name,Email,Current Room,Current Floor\n';
  data.students.forEach((s: any) => {
    csv += `${s.roll_no},"${s.name}","${s.email}","${s.current_room || 'N/A'}","${s.current_floor || 'N/A'}"\n`;
  });

  csv += '\n\nPREFERENCES\nRoll No,Preferred Floor\n';
  data.preferences.forEach((p: any) => {
    csv += `${p.roll_no},"${p.preferred_floor === 'B' ? 'Basement' : 'Upper'}"\n`;
  });

  csv += '\n\nWINGS\nWing ID,Name,Creator,Preferred Floor\n';
  data.wings.forEach((w: any) => {
    csv += `"${w.id}","${w.name}","${w.creator_roll_no}","${w.preferred_floor === 'B' ? 'Basement' : 'Upper'}"\n`;
  });

  csv += '\n\nWING MEMBERS\nWing ID,Roll No\n';
  data.wing_members.forEach((m: any) => {
    csv += `"${m.wing_id}","${m.roll_no}"\n`;
  });

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="hostel-allocation-export.csv"'
    }
  });
}
