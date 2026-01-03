'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function PreferencesPage() {
  const router = useRouter();
  const [preference, setPreference] = useState<string | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchPreference = async () => {
      try {
        console.log('[preferences] fetching preference from /api/preferences');
        const res = await fetch('/api/preferences', { credentials: 'include' });
        console.log('[preferences] /api/preferences response status:', res.status);
        
        if (!res.ok) {
          if (res.status === 401) {
            console.log('[preferences] unauthorized, redirecting to login');
            router.push('/login');
            return;
          }
          const errText = await res.text();
          console.log('[preferences] error response:', errText);
          setError('Failed to load preferences');
          return;
        }

        const data = await res.json();
        console.log('[preferences] preference data:', data);
        if (data && data.preferred_floor) {
          setPreference(data.preferred_floor);
          setSelectedFloor(data.preferred_floor);
        }
      } catch (err) {
        setError('Error loading preferences');
        console.error('[preferences] error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPreference();
  }, [router]);

  const handleSubmit = async (floor: string) => {
    if (preference) {
      setError('Your floor preference has already been submitted and cannot be changed.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      console.log('[preferences] submitting preference:', floor);
      const res = await fetch('/api/preferences', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferred_floor: floor })
      });

      console.log('[preferences] POST response status:', res.status);
      const data = await res.json();
      console.log('[preferences] POST response data:', data);

      if (!res.ok) {
        setError(data.error || 'Failed to submit preference');
        return;
      }

      setPreference(floor);
      setSuccess(`Floor preference set to ${floor === 'B' ? 'Basement' : 'Upper'}`);
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (err) {
      setError('Error submitting preference');
      console.error('[preferences] error:', err);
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
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/dashboard" className="text-blue-400 hover:text-blue-300 mb-4 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-white">Floor Preferences</h1>
          <p className="text-slate-400 mt-2">Select your preferred hostel floor (Submit once)</p>

          <div className="mt-4 bg-yellow-900 border border-yellow-700 rounded-lg p-3">
            <p className="text-yellow-100 text-sm">
              <strong>Important:</strong> Talk to your friends and form a wing first — only then set your floor preference. Once submitted, your preference cannot be changed.
            </p>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-700">
          {preference ? (
            <>
              <div className="bg-green-900 border border-green-700 rounded-lg p-4 mb-6">
                <p className="text-green-200">
                  <span className="font-semibold">✓ Preference Submitted</span>
                  <br />
                  Your floor preference has been recorded and cannot be changed.
                </p>
              </div>

              <div className="bg-slate-700 rounded-lg p-6">
                <p className="text-slate-400 mb-2">Your Current Preference:</p>
                <div className="text-3xl font-bold text-white">
                  {preference === 'B' ? 'Basement (B)' : 'Upper (U)'}
                </div>
              </div>
            </>
          ) : (
            <>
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
                {/* Basement Option */}
                <div
                  onClick={() => !submitting && setSelectedFloor('B')}
                  className={`p-6 rounded-lg cursor-pointer transition border-2 ${
                    selectedFloor === 'B'
                      ? 'bg-blue-900 border-blue-500'
                      : 'bg-slate-700 border-slate-600 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-start">
                    <div className={`w-5 h-5 rounded border-2 mt-1 mr-4 flex items-center justify-center ${
                      selectedFloor === 'B'
                        ? 'bg-blue-500 border-blue-500'
                        : 'border-slate-400'
                    }`}>
                      {selectedFloor === 'B' && <div className="w-2 h-2 bg-white rounded-full" />}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-white">Basement (B)</h3>
                      <p className="text-slate-300 mt-1">Lower level accommodation</p>
                    </div>
                  </div>
                </div>

                {/* Upper Option */}
                <div
                  onClick={() => !submitting && setSelectedFloor('U')}
                  className={`p-6 rounded-lg cursor-pointer transition border-2 ${
                    selectedFloor === 'U'
                      ? 'bg-blue-900 border-blue-500'
                      : 'bg-slate-700 border-slate-600 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-start">
                    <div className={`w-5 h-5 rounded border-2 mt-1 mr-4 flex items-center justify-center ${
                      selectedFloor === 'U'
                        ? 'bg-blue-500 border-blue-500'
                        : 'border-slate-400'
                    }`}>
                      {selectedFloor === 'U' && <div className="w-2 h-2 bg-white rounded-full" />}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-white">Upper (U)</h3>
                      <p className="text-slate-300 mt-1">Upper level accommodation</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <button
                onClick={() => handleSubmit(selectedFloor)}
                disabled={!selectedFloor || submitting}
                className="w-full mt-8 px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-slate-600 text-white font-semibold rounded-lg transition"
              >
                {submitting ? 'Submitting...' : 'Submit Preference'}
              </button>

              <p className="text-slate-400 text-sm mt-4 text-center">
                Note: Once submitted, your floor preference cannot be changed.
              </p>
            </>
          )}
        </div>

        {/* Info Banner */}
        <div className="mt-8 bg-slate-700 rounded-lg p-4 border-l-4 border-blue-500">
          <p className="text-slate-200">
            <span className="font-semibold">Important:</span> Your floor preference will be used during room allocation. 
            Please choose carefully as it cannot be modified after submission.
          </p>
        </div>
      </div>
    </div>
  );
}
