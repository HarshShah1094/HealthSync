'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowLeft, Eye, EyeOff, Lock, Mail, Shield, Stethoscope, User } from 'lucide-react';
import { ThemeToggleButton } from '@/app/components/ThemeContext';
import { useToast } from '@/app/components/ToastContext';

type UserRole = 'patient' | 'doctor' | 'admin';

interface FormData {
  email: string;
  password: string;
  role: UserRole;
}

interface SignInResponse {
  role: UserRole;
  name: string;
  error?: string;
  details?: string;
}

interface SignInFormProps {
  onSwitchToSignUp: () => void;
}

const roleOptions: { value: UserRole; label: string; icon: React.ComponentType<{ className?: string }>; accent: string }[] = [
  { value: 'doctor', label: 'Doctor', icon: Stethoscope, accent: 'from-indigo-500 to-violet-600' },
  { value: 'patient', label: 'Patient', icon: User, accent: 'from-teal-500 to-cyan-500' },
  { value: 'admin', label: 'Admin', icon: Shield, accent: 'from-rose-500 to-amber-500' },
];

export default function SignInForm({ onSwitchToSignUp }: SignInFormProps) {
  const { showToast } = useToast();
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    role: 'doctor',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const normalizedEmail = formData.email.trim().toLowerCase();
      const res = await fetch('/api/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalizedEmail,
          password: formData.password,
          role: formData.role,
        }),
        credentials: 'include',
      });

      const rawText = await res.text();
      let data: SignInResponse | null = null;
      try {
        data = rawText ? (JSON.parse(rawText) as SignInResponse) : null;
      } catch {
        throw new Error('Invalid response from server');
      }

      if (!res.ok || !data) {
        throw new Error(data?.error || data?.details || `Sign in failed (${res.status})`);
      }

      localStorage.removeItem('userEmail');
      localStorage.removeItem('userName');
      localStorage.removeItem('userRole');

      localStorage.setItem('userEmail', normalizedEmail);
      localStorage.setItem('userName', data.name);
      localStorage.setItem('userRole', data.role);

      showToast(`Welcome back, ${data.name || 'User'}!`, 'success');

      const redirectPath =
        data.role === 'doctor'
          ? '/dashboard/doctor'
          : data.role === 'admin'
          ? '/dashboard/admin'
          : '/dashboard/patient';

      window.location.href = redirectPath;
    } catch (err: unknown) {
      const msg =
        err instanceof TypeError && err.message === 'Failed to fetch'
          ? 'Network error: Unable to connect to server.'
          : err instanceof Error
          ? err.message
          : 'Failed to sign in. Please try again.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-cyan-50/50 to-indigo-100/60 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/40 overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-teal-400/25 dark:bg-teal-500/15 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-indigo-400/25 dark:bg-indigo-600/20 blur-3xl animate-float-slow" />

      <div className="relative z-10 w-full max-w-md animate-fade-in-up">
        <div className="flex items-center justify-between mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <ThemeToggleButton />
        </div>

        <div className="glass-card rounded-3xl p-7 sm:p-9">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/30 mb-3">
              <Activity className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to HealthSync</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Choose your role and access your portal
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 px-4 py-3 text-sm text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Select Role
              </label>
              <div className="grid grid-cols-3 gap-2">
                {roleOptions.map((opt) => {
                  const Icon = opt.icon;
                  const selected = formData.role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, role: opt.value }))}
                      className={`flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        selected
                          ? `bg-gradient-to-r ${opt.accent} text-white border-transparent shadow-md`
                          : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                  required
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-600 animate-gradient-flow shadow-lg shadow-cyan-500/25 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-600 dark:text-slate-400 mt-6">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={onSwitchToSignUp}
              className="font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
            >
              Sign Up
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}