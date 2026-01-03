'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Wing {
  id: string;
  name: string;
  creator_roll_no: string;
  preferred_floor: string;
  wing_code?: number | null;
  status?: string;
}

export default function WingsPage() {
  const router = useRouter();
  const [wings, setWings] = useState<Wing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'view' | 'create' | 'join'>('view');
  const [wingName, setWingName] = useState('');
  const [wingCode, setWingCode] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [currentRollNo, setCurrentRollNo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);

  useEffect(() => {
    const fetchWings = async () => {
      try {
        const meRes = await fetch('/api/auth/me', { credentials: 'include' });
        if (meRes.ok) {
          const me = await meRes.json();
          setCurrentRollNo(me.roll_no || null);
        }
      } catch (e) {
        console.warn('Could not fetch current user');
      }

      try {
        console.log('[wings] fetching wings from /api/wings');
        const res = await fetch('/api/wings', { credentials: 'include' });
        console.log('[wings] /api/wings response status:', res.status);
        
        if (!res.ok) {
          if (res.status === 401) {
            console.log('[wings] unauthorized, redirecting to login');
            router.push('/login');
            return;
          }
          console.log('[wings] failed to load wings');
          setError('Failed to load wings');
          return;
        }

        const data = await res.json();
        console.log('[wings] wings data:', data);
        setWings(data || []);
      } catch (err) {
        setError('Error loading wings');
        console.error('[wings] error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchWings();
  }, [router]);

  const handleCreateWing = async () => {
    if (!wingName.trim()) {
      setError('Wing name is required');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      console.log('[wings] creating wing with name:', wingName);
      const payload: any = { name: wingName };
      if (wingCode && wingCode.trim().length > 0) payload.wing_code = Number(wingCode);

      const res = await fetch('/api/wings', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      console.log('[wings] POST /api/wings response status:', res.status);
      const data = await res.json();
      console.log('[wings] POST response data:', data);

      if (!res.ok) {
        setError(data.error || 'Failed to create wing');
        return;
      }

      setSuccess('Wing created successfully!');
      setWingName('');
      setWingCode('');
      
      // If server returned a wing_code include it in UI
      if (data.wing_code) {
        setGeneratedToken(String(data.wing_code));
      }
      
      // Refresh wings list
      console.log('[wings] refreshing wings list');
      const wingsRes = await fetch('/api/wings', { credentials: 'include' });
      if (wingsRes.ok) {
        const wingsData = await wingsRes.json() || [];
        console.log('[wings] refreshed wings:', wingsData);
        setWings(wingsData);
        try {
          const meRes = await fetch('/api/auth/me', { credentials: 'include' });
          if (meRes.ok) setCurrentRollNo((await meRes.json()).roll_no || null);
        } catch {}
      }
    } catch (err) {
      setError('Error creating wing');
      console.error('[wings] error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleJoin = async (wingId: string, newStatus: 'OPEN' | 'LOCKED') => {
    try {
      const res = await fetch(`/api/wings/${wingId}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || 'Failed to update wing status');
        return;
      }
      setWings(prev => prev.map(w => (w.id === wingId ? { ...w, status: newStatus } : w)));
    } catch (e) {
      console.error('toggleJoin error', e);
      setError('Error updating wing status');
    }
  };

  // Invites no longer used; wing_code is provided during creation instead.

  const handleJoinWing = async () => {
    if (!inviteToken.trim()) {
      setError('Invite token is required');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/wings/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: inviteToken })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to join wing');
        return;
      }

      setSuccess('Successfully joined wing!');
      setInviteToken('');
      
      // Refresh wings list
      const wingsRes = await fetch('/api/wings');
      if (wingsRes.ok) {
        setWings(await wingsRes.json() || []);
      }
    } catch (err) {
      setError('Error joining wing');
      console.error(err);
    } finally {
      setSubmitting(false);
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
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/dashboard" className="text-blue-400 hover:text-blue-300 mb-4 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-white">Wing Management</h1>
          <div className="mt-3 bg-slate-700 rounded-lg p-3 border-l-4 border-blue-500">
            <p className="text-slate-200 text-sm">
              Form a wing with friends before setting your floor preference. If you want to go solo (not join a wing), create a wing with your full roll number in ALL CAPS as the wing name and choose a unique 4-digit code. For admin help contact SAI KIRAN on the Gandhi Hostel WhatsApp group.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 border-b border-slate-700">
          {['view', 'create', 'join'].map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t as any);
                setError(null);
                setSuccess(null);
              }}
              className={`px-6 py-3 font-semibold transition ${
                tab === t
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              {t === 'view' && 'My Wings'}
              {t === 'create' && 'Create Wing'}
              {t === 'join' && 'Join Wing'}
            </button>
          ))}
        </div>

        {/* View Wings Tab */}
        {tab === 'view' && (
          <div>
            {wings.length === 0 ? (
              <div className="bg-slate-800 rounded-lg p-8 text-center border border-slate-700">
                <p className="text-slate-400 mb-4">You are not part of any wings yet</p>
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={() => setTab('create')}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded"
                  >
                    Create a Wing
                  </button>
                  <button
                    onClick={() => setTab('join')}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded"
                  >
                    Join a Wing
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4">
                {wings.map((wing) => (
                  <div key={wing.id} className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-semibold text-white">{wing.name}</h3>
                        {currentRollNo === wing.creator_roll_no ? (
                          <p className="text-slate-400 text-sm">Created by You</p>
                        ) : null}
                        {wing.wing_code ? (
                          <p className="text-slate-300 text-sm mt-1">Code: <span className="font-mono">{String(wing.wing_code).padStart(4, '0')}</span></p>
                        ) : null}
                        {currentRollNo === wing.creator_roll_no ? (
                          <div className="mt-3">
                            {wing.status === 'LOCKED' ? (
                              <button onClick={() => toggleJoin(wing.id, 'OPEN')} className="px-3 py-1 bg-green-600 text-white rounded text-sm">Enable Joining</button>
                            ) : (
                              <button onClick={() => toggleJoin(wing.id, 'LOCKED')} className="px-3 py-1 bg-red-600 text-white rounded text-sm">Disable Joining</button>
                            )}
                          </div>
                        ) : null}
                      </div>
                      <span className="px-3 py-1 bg-blue-900 text-blue-200 rounded text-sm">
                        {wing.preferred_floor === 'B' ? 'Basement' : 'Upper'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Create Wing Tab */}
        {tab === 'create' && (
          <div className="bg-slate-800 rounded-lg p-8 border border-slate-700">
            {error && (
              <div className="bg-red-900 border border-red-700 rounded-lg p-4 mb-6">
                <p className="text-red-200">{error}</p>
              </div>
            )}
            {success && (
              <div className="bg-green-900 border border-green-700 rounded-lg p-4 mb-6">
                <p className="text-green-200">{success}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-white font-semibold mb-2">Wing Name</label>
                <input
                  type="text"
                  value={wingName}
                  onChange={(e) => setWingName(e.target.value)}
                  placeholder="e.g., Basement Crew, Upper Wing A"
                  className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-white font-semibold mb-2">4-digit Wing Code (unique)</label>
                <input
                  type="text"
                  value={wingCode}
                  onChange={(e) => setWingCode(e.target.value)}
                  placeholder="e.g., 1234"
                  maxLength={4}
                  className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-slate-400 text-sm mt-2">If you plan to go solo, enter your full roll number (ALL CAPS) as the wing name and pick a unique 4-digit code.</p>
              </div>

              <p className="text-slate-400 text-sm">
                Your floor preference will be set based on your earlier selection
              </p>

              <button
                onClick={handleCreateWing}
                disabled={submitting || !wingName.trim()}
                className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-slate-600 text-white font-semibold rounded-lg transition"
              >
                {submitting ? 'Creating...' : 'Create Wing'}
              </button>
            </div>

            {generatedToken && (
              <div className="mt-8 bg-blue-900 rounded-lg p-6 border border-blue-700">
                <p className="text-blue-200 mb-3">
                  <span className="font-semibold">Invite Token Generated:</span>
                </p>
                <div className="bg-slate-900 rounded p-3 mb-4 break-all font-mono text-white">
                  {generatedToken}
                </div>
                <p className="text-blue-200 text-sm">
                  Share this token with others to invite them to your wing (via WhatsApp, email, etc.)
                </p>
              </div>
            )}
          </div>
        )}

        {/* Join Wing Tab */}
        {tab === 'join' && (
          <div className="bg-slate-800 rounded-lg p-8 border border-slate-700">
            {error && (
              <div className="bg-red-900 border border-red-700 rounded-lg p-4 mb-6">
                <p className="text-red-200">{error}</p>
              </div>
            )}
            {success && (
              <div className="bg-green-900 border border-green-700 rounded-lg p-4 mb-6">
                <p className="text-green-200">{success}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-white font-semibold mb-2">Invite Token</label>
                <input
                  type="text"
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                  placeholder="Paste the invite token here"
                  className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                onClick={handleJoinWing}
                disabled={submitting || !inviteToken.trim()}
                className="w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-600 text-white font-semibold rounded-lg transition"
              >
                {submitting ? 'Joining...' : 'Join Wing'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
