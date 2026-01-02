'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Login() {
  const router = useRouter();
  const [roll, setRoll] = useState('');
  const [pass, setPass] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setMsg('');
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roll_no: roll, password: pass })
      });

      if (res.ok) {
        setMsg('Logged in successfully! Redirecting...');
        setTimeout(() => {
          // Force a full-page navigation so the browser will include the
          // session cookie for server-side RSC requests.
          window.location.assign('/dashboard');
        }, 500);
      } else {
        let data: any = null;
        try {
          // Some error responses may be empty or not JSON; guard against that.
          data = await res.json();
        } catch (e) {
          console.warn('Failed to parse JSON from login response', e);
        }

        setMsg((data && (data.error || data.message)) || 'Login failed. Please check your credentials.');
      }
    } catch (error) {
      setMsg('An error occurred. Please try again.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      submit();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="w-full max-w-md p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
        <h1 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-8">
          Gandhi Bhavan
        </h1>
        <p className="text-center text-gray-600 dark:text-gray-400 mb-6">
          Hostel Room Allocator
        </p>
        
        <div className="space-y-4">
          <input
            type="text"
            id="roll_no"
            name="roll_no"
            autoComplete="username"
            placeholder="Roll Number"
            value={roll}
            onChange={e => setRoll(e.target.value)}
            onKeyPress={handleKeyPress}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="password"
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="6-digit password"
            value={pass}
            onChange={e => setPass(e.target.value)}
            onKeyPress={handleKeyPress}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={submit}
            disabled={loading}
            className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition-colors"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </div>

        {msg && (
          <p className={`mt-4 text-center font-medium ${msg.includes('successfully') ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}
