'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface AdminStats {
  totalStudents: number;
  studentsWithPreferences: number;
  totalWings: number;
  totalWingMembers: number;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [tab, setTab] = useState<'overview' | 'actions' | 'data'>('overview');
  const [resetRollNo, setResetRollNo] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Check if user is admin
        const meRes = await fetch('/api/auth/me');
        if (!meRes.ok) {
          router.push('/login');
          return;
        }

        // Fetch lock status
        const lockRes = await fetch('/api/admin/lock');
        if (lockRes.ok) {
          const lockData = await lockRes.json();
          setLocked(lockData.locked);
        }

        // For stats, we need to fetch via export
        const exportRes = await fetch('/api/admin/export');
        if (exportRes.ok) {
          const data = await exportRes.json();
          setStats({
            totalStudents: data.students.length,
            studentsWithPreferences: data.preferences.length,
            totalWings: data.wings.length,
            totalWingMembers: data.wing_members.length
          });
        } else if (exportRes.status === 401) {
          router.push('/login');
        } else {
          setError('Failed to load admin data');
        }
      } catch (err) {
        setError('Error loading admin data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [router]);

  const handleToggleLock = async () => {
    try {
      const res = await fetch('/api/admin/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locked: !locked })
      });

      if (res.ok) {
        const data = await res.json();
        setLocked(data.locked);
        setMessage(data.message);
        setTimeout(() => setMessage(null), 3000);
      } else {
        setError('Failed to update lock status');
      }
    } catch (err) {
      setError('Error updating lock status');
      console.error(err);
    }
  };

  const handleResetPassword = async () => {
    if (!resetRollNo.trim()) {
      setError('Roll number is required');
      return;
    }

    try {
      const res = await fetch(`/api/admin/reset-password/${resetRollNo}`, {
        method: 'POST'
      });

      const data = await res.json();

      if (res.ok) {
        setMessage(`Password reset: ${data.temporary_password}`);
        setResetRollNo('');
      } else {
        setError(data.error || 'Failed to reset password');
      }
    } catch (err) {
      setError('Error resetting password');
      console.error(err);
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      const res = await fetch(`/api/admin/export?format=${format}`);
      if (!res.ok) {
        setError('Failed to export data');
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'csv' ? 'allocation-export.csv' : 'allocation-export.json';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError('Error exporting data');
      console.error(err);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
            <p className="text-slate-400 mt-2">System Management & Data Export</p>
          </div>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-6 rounded transition"
          >
            Logout
          </button>
        </div>

        {/* Messages */}
        {message && (
          <div className="bg-green-900 border border-green-700 rounded-lg p-4 mb-6">
            <p className="text-green-200">{message}</p>
          </div>
        )}
        {error && (
          <div className="bg-red-900 border border-red-700 rounded-lg p-4 mb-6">
            <p className="text-red-200">{error}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-8 border-b border-slate-700">
          {['overview', 'actions', 'data'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t as any)}
              className={`px-6 py-3 font-semibold transition ${
                tab === t
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              {t === 'overview' && 'Overview'}
              {t === 'actions' && 'Actions'}
              {t === 'data' && 'Export Data'}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === 'overview' && stats && (
          <div>
            {/* Lock Status Banner */}
            <div
              className={`rounded-lg p-6 mb-8 border-2 ${
                locked
                  ? 'bg-red-900 border-red-700'
                  : 'bg-green-900 border-green-700'
              }`}
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className={locked ? 'text-red-200' : 'text-green-200'}>
                    <span className="font-semibold text-lg">
                      {locked ? '🔒 SUBMISSIONS LOCKED' : '🔓 SUBMISSIONS OPEN'}
                    </span>
                  </p>
                  <p className={locked ? 'text-red-300 text-sm mt-1' : 'text-green-300 text-sm mt-1'}>
                    {locked
                      ? 'Students cannot submit preferences or join wings'
                      : 'Students can submit preferences and join wings'}
                  </p>
                </div>
                <button
                  onClick={handleToggleLock}
                  className={`px-6 py-2 font-semibold rounded transition ${
                    locked
                      ? 'bg-green-600 hover:bg-green-700 text-white'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                >
                  {locked ? 'Unlock' : 'Lock'}
                </button>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                <p className="text-slate-400 text-sm">Total Students</p>
                <p className="text-3xl font-bold text-white mt-2">{stats.totalStudents}</p>
              </div>

              <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                <p className="text-slate-400 text-sm">With Preferences</p>
                <p className="text-3xl font-bold text-blue-400 mt-2">{stats.studentsWithPreferences}</p>
                <p className="text-slate-500 text-xs mt-2">
                  {((stats.studentsWithPreferences / stats.totalStudents) * 100).toFixed(1)}%
                </p>
              </div>

              <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                <p className="text-slate-400 text-sm">Total Wings</p>
                <p className="text-3xl font-bold text-purple-400 mt-2">{stats.totalWings}</p>
              </div>

              <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                <p className="text-slate-400 text-sm">In Wings</p>
                <p className="text-3xl font-bold text-green-400 mt-2">{stats.totalWingMembers}</p>
              </div>
            </div>
          </div>
        )}

        {/* Actions Tab */}
        {tab === 'actions' && (
          <div className="space-y-6">
            {/* Reset Password */}
            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
              <h2 className="text-xl font-semibold text-white mb-4">Reset Student Password</h2>
              <div className="space-y-4">
                <input
                  type="text"
                  value={resetRollNo}
                  onChange={(e) => setResetRollNo(e.target.value)}
                  placeholder="Enter student roll number"
                  className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={handleResetPassword}
                  disabled={!resetRollNo.trim()}
                  className="w-full px-4 py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-600 text-white font-semibold rounded-lg transition"
                >
                  Generate Temporary Password
                </button>
              </div>
              <p className="text-slate-400 text-sm mt-4">
                This will generate a random 6-digit password. Share it securely with the student.
              </p>
            </div>

            {/* Remove from Wing */}
            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
              <h2 className="text-xl font-semibold text-white mb-4">Emergency: Remove from Wing</h2>
              <p className="text-slate-400 mb-4">
                This functionality is available through the data export and manual intervention.
              </p>
            </div>
          </div>
        )}

        {/* Export Data Tab */}
        {tab === 'data' && (
          <div className="space-y-6">
            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
              <h2 className="text-xl font-semibold text-white mb-4">Export Data</h2>
              <p className="text-slate-400 mb-6">
                Download complete allocation data for processing and analysis.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => handleExport('json')}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
                >
                  Export as JSON
                </button>
                <button
                  onClick={() => handleExport('csv')}
                  className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition"
                >
                  Export as CSV
                </button>
              </div>

              <p className="text-slate-400 text-sm mt-4">
                <span className="font-semibold">Includes:</span> Students, Preferences, Wings, Wing Members
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
