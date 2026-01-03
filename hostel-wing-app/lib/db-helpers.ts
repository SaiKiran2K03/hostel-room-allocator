import { supabase } from './supabase';

// DB Helpers - Students
export async function getStudent(roll_no: string) {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('roll_no', roll_no)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('[db-helpers] getStudent query error:', error);
    throw error;
  }
  
  if (data) {
    console.log('[db-helpers] getStudent result for', roll_no, ':', data);
  } else {
    console.log('[db-helpers] getStudent returned null for', roll_no);
  }
  
  return data || null;
}

export async function getAllStudents() {
  const { data, error } = await supabase
    .from('students')
    .select('*');
  
  if (error) throw error;
  return data || [];
}

// DB Helpers - Users
export async function getUser(roll_no: string) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('roll_no', roll_no)
    .single();
  
  if (error && error.code !== 'PGRST116') throw error;
  return data || null;
}

export async function createUser(roll_no: string, password_hash: string) {
  const { data, error } = await supabase
    .from('users')
    .insert({ roll_no, password_hash })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// DB Helpers - Preferences
export async function getPreference(roll_no: string) {
  const { data, error } = await supabase
    .from('preferences')
    .select('*')
    .eq('roll_no', roll_no)
    .single();
  
  if (error && error.code !== 'PGRST116') throw error;
  return data || null;
}

export async function createPreference(roll_no: string, preferred_floor: string) {
  const { data, error } = await supabase
    .from('preferences')
    .insert({ roll_no, preferred_floor })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function getAllPreferences() {
  const { data, error } = await supabase
    .from('preferences')
    .select('*');
  
  if (error) throw error;
  return data || [];
}

// DB Helpers - Wings
export async function getWing(id: string) {
  console.log('[db-helpers] getWing - id:', id);
  const { data, error } = await supabase
    .from('wings')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('[db-helpers] getWing error:', error);
    throw error;
  }
  console.log('[db-helpers] getWing result:', data);
  return data || null;
}

export async function getWingsByStudent(roll_no: string) {
  console.log('[db-helpers] getWingsByStudent - roll_no:', roll_no);
  const { data, error } = await supabase
    .from('wing_members')
    .select('wing_id')
    .eq('roll_no', roll_no);
  
  if (error) {
    console.error('[db-helpers] getWingsByStudent wing_members error:', error);
    throw error;
  }
  
  const wingIds = data?.map(m => m.wing_id) || [];
  console.log('[db-helpers] getWingsByStudent found wingIds:', wingIds);
  if (wingIds.length === 0) return [];
  
  const { data: wings, error: wError } = await supabase
    .from('wings')
    .select('*')
    .in('id', wingIds);
  
  if (wError) {
    console.error('[db-helpers] getWingsByStudent wings error:', wError);
    throw wError;
  }
  console.log('[db-helpers] getWingsByStudent result:', wings);
  return wings || [];
}

export async function createWing(name: string, creator_roll_no: string, preferred_floor: string, wing_code?: number) {
  console.log('[db-helpers] createWing - name:', name, 'creator:', creator_roll_no, 'floor:', preferred_floor, 'wing_code:', wing_code);
  const insertObj: any = { wing_name: name, created_by: creator_roll_no, preferred_floor };
  if (typeof wing_code === 'number') insertObj.wing_code = wing_code;

  const { data, error } = await supabase
    .from('wings')
    .insert(insertObj)
    .select()
    .single();
  
  if (error) {
    console.error('[db-helpers] createWing error:', error);
    throw error;
  }
  console.log('[db-helpers] createWing created:', data);
  return data;
}

export async function getWingMembers(wing_id: string) {
  const { data, error } = await supabase
    .from('wing_members')
    .select('roll_no')
    .eq('wing_id', wing_id);
  
  if (error) throw error;
  return data?.map(m => m.roll_no) || [];
}

export async function getWingByCode(wing_code: number) {
  const { data, error } = await supabase
    .from('wings')
    .select('*')
    .eq('wing_code', wing_code)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('[db-helpers] getWingByCode error:', error);
    throw error;
  }
  return data || null;
}

export async function addWingMember(wing_id: string, roll_no: string) {
  const { data, error } = await supabase
    .from('wing_members')
    .insert({ wing_id, roll_no })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function removeWingMember(wing_id: string, roll_no: string) {
  const { error } = await supabase
    .from('wing_members')
    .delete()
    .eq('wing_id', wing_id)
    .eq('roll_no', roll_no);
  
  if (error) throw error;
}

// DB Helpers - Invites
export async function createInvite(wing_id: string, token: string) {
  const { data, error } = await supabase
    .from('wing_invites')
    .insert({ wing_id, token, used_at: null })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function getInviteByToken(token: string) {
  const { data, error } = await supabase
    .from('wing_invites')
    .select('*')
    .eq('token', token)
    .is('used_at', null)
    .single();
  
  if (error && error.code !== 'PGRST116') throw error;
  return data || null;
}

export async function markInviteUsed(token: string) {
  const { data, error } = await supabase
    .from('wing_invites')
    .update({ used_at: new Date().toISOString() })
    .eq('token', token)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// DB Helpers - System State
export async function getSystemLock() {
  const { data, error } = await supabase
    .from('system_state')
    .select('locked')
    .eq('id', 1)
    .single();
  
  if (error && error.code !== 'PGRST116') return false;
  return data?.locked || false;
}

export async function setSystemLock(locked: boolean) {
  const { data, error } = await supabase
    .from('system_state')
    .update({ locked })
    .eq('id', 1)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// DB Helpers - Admin
export async function isAdmin(roll_no: string) {
  const { data, error } = await supabase
    .from('users')
    .select('is_admin')
    .eq('roll_no', roll_no)
    .single();
  
  if (error && error.code !== 'PGRST116') return false;
  return data?.is_admin || false;
}

export async function resetUserPassword(roll_no: string, password_hash: string) {
  const { data, error } = await supabase
    .from('users')
    .update({ password_hash })
    .eq('roll_no', roll_no)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// Update wing status (OPEN or LOCKED)
export async function updateWingStatus(wing_id: string, status: 'OPEN' | 'LOCKED') {
  const { data, error } = await supabase
    .from('wings')
    .update({ status })
    .eq('id', wing_id)
    .select()
    .single();

  if (error) {
    console.error('[db-helpers] updateWingStatus error:', error);
    throw error;
  }
  return data;
}
