'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';

export function AdminLogin({
  wordmark,
  onSuccess,
}: {
  wordmark: string;
  onSuccess: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials');
      } else {
        onSuccess();
      }
    } catch {
      setError('Unable to reach server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF8F5] px-4">
      <div className="w-full max-w-md border border-[#E5E0D8] bg-[#FAF8F5] p-8 sm:p-10">
        <div className="text-center border-b border-[#E5E0D8] pb-6">
          <p className="font-editorial text-2xl tracking-[0.22em] uppercase text-[#1F1D1B]">
            {wordmark || 'KALA STUDIO'}
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#6A635B]">
            <Lock className="h-3 w-3 text-[#8C4A32]" />
            <span>Admin Sign In</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#6A635B] mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter admin email"
              className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#6A635B] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
            />
          </div>

          {error && (
            <div className="border border-[#8C4A32] bg-[#8C4A32]/10 p-3 text-xs text-[#8C4A32]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-[2px] bg-[#8C4A32] py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#FAF8F5] hover:bg-[#723A26] transition-colors disabled:opacity-50"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E5E0D8] pt-4 text-[11px] text-[#6A635B]">
          <Link
            href="/"
            className="inline-block text-[#8C4A32] underline underline-offset-4 hover:text-[#1F1D1B]"
          >
            ← Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
