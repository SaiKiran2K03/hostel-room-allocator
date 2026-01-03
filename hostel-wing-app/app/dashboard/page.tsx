'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface StudentData {
  roll_no: string;
  name: string;
  email: string;
  current_room: string | null;
  current_floor: string | null;
}

export default function Dashboard() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStudent = async () => {
      try {
        console.log('[dashboard] fetching current user from /api/auth/me');
        // First get current user
        const meRes = await fetch('/api/auth/me', { credentials: 'include' });
        console.log('[dashboard] /api/auth/me response status:', meRes.status);
        
        if (!meRes.ok) {
          console.log('[dashboard] auth/me failed with status', meRes.status, 'redirecting to login');
          router.push('/login');
          return;
        }

        const me = await meRes.json();
        console.log('[dashboard] current user:', me);
        
        // Then fetch student details
        console.log('[dashboard] fetching student details from /api/students/' + me.roll_no);
        const res = await fetch(`/api/students/${me.roll_no}`, { credentials: 'include' });
        console.log('[dashboard] /api/students response status:', res.status);
        
        if (!res.ok) {
          const errText = await res.text();
          console.log('[dashboard] failed to fetch student data, error:', errText);
          setError('Failed to load student data');
          return;
        }

        const data = await res.json();
        console.log('[dashboard] student data received:', data);
        setStudent(data);
      } catch (err) {
        setError('Error loading student data');
        console.error('[dashboard] error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStudent();
  }, [router]);

  const handleLogout = async () => {
      try {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
        router.push('/login');
      } catch (err) {
        console.error('Logout failed:', err);
      }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-white text-center">
          <p className="text-lg mb-4">{error || 'Failed to load student data'}</p>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-6 rounded transition"
          >
            Logout
          </button>
        </div>

        {/* Student Info Card */}
        <div className="bg-slate-800 rounded-lg shadow-lg p-6 mb-8 border border-slate-700">
          <h2 className="text-2xl font-semibold text-white mb-6">Student Information</h2>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center py-3 border-b border-slate-600">
              <span className="text-slate-300">Roll Number:</span>
              <span className="text-white font-semibold">{student.roll_no}</span>
            </div>
            
            <div className="flex justify-between items-center py-3 border-b border-slate-600">
              <span className="text-slate-300">Name:</span>
              <span className="text-white font-semibold">{student.name}</span>
            </div>
            
            <div className="flex justify-between items-center py-3 border-b border-slate-600">
              <span className="text-slate-300">Email:</span>
              <span className="text-white font-semibold">{student.email}</span>
            </div>
            
            <div className="flex justify-between items-center py-3 border-b border-slate-600">
              <span className="text-slate-300">Current Room:</span>
              <span className="text-white font-semibold">
                {student.current_room || 'Not assigned'}
              </span>
            </div>
            
            <div className="flex justify-between items-center py-3">
              <span className="text-slate-300">Current Floor:</span>
              <span className="text-white font-semibold">
                {student.current_floor || 'Not assigned'}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link href="/preferences" className="block">
            <div className="bg-blue-600 hover:bg-blue-700 rounded-lg p-6 cursor-pointer transition text-white">
              <h3 className="text-xl font-semibold mb-2">Floor Preferences</h3>
              <p className="text-blue-100">Set your preferred floor (Basement/Upper)</p>
            </div>
          </Link>

          <Link href="/wings" className="block">
            <div className="bg-purple-600 hover:bg-purple-700 rounded-lg p-6 cursor-pointer transition text-white">
              <h3 className="text-xl font-semibold mb-2">Wing Management</h3>
              <p className="text-purple-100">Create or join a wing</p>
            </div>
          </Link>
        </div>

        {/* Info Banner */}
        <div className="mt-8 bg-slate-700 rounded-lg p-4 border-l-4 border-blue-500">
          <p className="text-slate-200">
            <span className="font-semibold">Note:</span> All information displayed here is read-only. 
            Your room and floor assignments are managed by the hostel administration.
          </p>
        </div>
        <div className="mt-4 bg-yellow-900 border border-yellow-700 rounded-lg p-3">
          <p className="text-yellow-100 text-sm">
            <strong>Quick Tips:</strong> Form a wing with your friends before setting your floor preference. If you prefer to go solo, create a wing with your roll number (ALL CAPS) as the wing name and pick a unique 4-digit code. For help, contact SAI KIRAN on the Gandhi Hostel WhatsApp group.
          </p>
        </div>
      </div>
    </div>
  );
}
