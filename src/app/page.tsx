'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  FileText,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react';
import { ThemeToggleButton } from './components/ThemeContext';

type RolePreviewKey = 'patient' | 'doctor' | 'admin';

const rolePreviews: Record<
  RolePreviewKey,
  {
    title: string;
    badge: string;
    gradient: string;
    description: string;
    bullets: string[];
  }
> = {
  patient: {
    title: 'Patient Care Portal',
    badge: 'For Patients',
    gradient: 'from-teal-500 to-cyan-500',
    description: 'Book appointments in seconds, track request approvals live, and keep your Case Number & visit history at your fingertips.',
    bullets: [
      'One-click appointment booking & rescheduling',
      'Live pending, accepted & completed status timeline',
      'Instant lookup of your assigned Medical Case Number',
    ],
  },
  doctor: {
    title: 'Doctor Clinical Workspace',
    badge: 'For Doctors',
    gradient: 'from-indigo-500 to-violet-600',
    description: 'Review incoming patient requests, inspect full prescription histories, and generate printable Rx prescriptions with auto-suggested medicines.',
    bullets: [
      'Real-time appointment requests with Accept / Reject actions',
      'Smart Rx Studio with medicine search & instant print/download',
      'Unified patient medical history & case number search',
    ],
  },
  admin: {
    title: 'Admin Command Center',
    badge: 'For Administrators',
    gradient: 'from-rose-500 to-amber-500',
    description: 'Monitor clinic activity with interactive charts, manage user roles safely, export patient history, and run JSON/CSV backups.',
    bullets: [
      'Interactive analytics for users & appointment pipelines',
      'One-click role management & audit log tracking',
      'CSV, Excel & JSON backup/restore tools',
    ],
  },
};

export default function HomePage() {
  const [activeRole, setActiveRole] = useState<RolePreviewKey>('patient');
  const current = rolePreviews[activeRole];

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-cyan-50/50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/40">
      {/* Animated background orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-teal-400/25 dark:bg-teal-500/15 blur-3xl animate-float-slow" />
      <div
        className="pointer-events-none absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-indigo-400/25 dark:bg-indigo-600/20 blur-3xl animate-float-slow"
        style={{ animationDelay: '2s' }}
      />

      {/* Top Navigation */}
      <header className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 via-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/30 group-hover:scale-105 transition-transform">
            <Activity className="w-5 h-5" />
          </div>
          <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">
            Health<span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-indigo-600">Sync</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggleButton />
          <Link
            href="/auth/signin"
            className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/80 transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/auth/signup"
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-600 animate-gradient-flow shadow-lg shadow-cyan-500/25 hover:scale-105 active:scale-95 transition-transform"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-teal-100/90 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800">
              <Sparkles className="w-3.5 h-3.5" />
              Next-Gen Connected Healthcare Platform
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
              Smarter Care,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-600 animate-gradient-flow">
                Zero Friction
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              Unify patient bookings, digital prescriptions, medical case tracking, and clinic administration in one fast, vibrant, role-protected workspace.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/auth/signup"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl font-semibold text-white bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-600 animate-gradient-flow shadow-xl shadow-cyan-500/30 hover:scale-[1.03] active:scale-95 transition-transform"
              >
                Create Free Account
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/auth/signin"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl font-semibold glass-card text-slate-800 dark:text-slate-100 hover:scale-[1.02] transition-transform"
              >
                Sign In to Portal
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-md">
              <div className="glass-card rounded-2xl p-3.5 text-center">
                <div className="text-xl font-bold text-teal-600 dark:text-teal-400">3 Portals</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Patient · Doctor · Admin</div>
              </div>
              <div className="glass-card rounded-2xl p-3.5 text-center">
                <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">Instant Rx</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Print &amp; Export</div>
              </div>
              <div className="glass-card rounded-2xl p-3.5 text-center">
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">JWT Auth</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Role Protected</div>
              </div>
            </div>
          </div>

          {/* Interactive Role Switcher Card */}
          <div className="lg:col-span-6 animate-fade-in-up" style={{ animationDelay: '0.12s' }}>
            <div className="glass-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
              <div className="flex flex-wrap gap-2 mb-6 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80">
                {(['patient', 'doctor', 'admin'] as RolePreviewKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveRole(key)}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-sm font-semibold capitalize transition-all cursor-pointer ${
                      activeRole === key
                        ? `bg-gradient-to-r ${rolePreviews[key].gradient} text-white shadow-md`
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>

              <div key={activeRole} className="animate-fade-in-up space-y-5">
                <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full text-white bg-gradient-to-r ${current.gradient}`}>
                  {current.badge}
                </span>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {current.title}
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
                  {current.description}
                </p>

                <ul className="space-y-3 pt-1">
                  {current.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
                      <span className={`mt-0.5 w-5 h-5 rounded-full bg-gradient-to-r ${current.gradient} text-white flex items-center justify-center shrink-0 text-xs`}>
                        ✓
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3">
                  <Link
                    href="/auth/signin"
                    className={`inline-flex items-center gap-2 text-sm font-semibold text-transparent bg-clip-text bg-gradient-to-r ${current.gradient} hover:opacity-80`}
                  >
                    Open {activeRole} sign-in <ArrowRight className="w-4 h-4 text-teal-500" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: CalendarCheck,
              title: 'Smart Appointments',
              desc: 'Seamless booking, rescheduling, and doctor approval workflows.',
              color: 'from-teal-500 to-emerald-500',
            },
            {
              icon: FileText,
              title: 'Digital Rx Studio',
              desc: 'Medicine autocomplete, auto-assigned CASE numbers, print & download.',
              color: 'from-indigo-500 to-blue-600',
            },
            {
              icon: Stethoscope,
              title: 'Clinical Timeline',
              desc: 'Search patients and view full diagnoses and medication history.',
              color: 'from-violet-500 to-fuchsia-500',
            },
            {
              icon: ShieldCheck,
              title: 'Role-Based Security',
              desc: 'HTTP-only JWT sessions protecting Patient, Doctor, and Admin APIs.',
              color: 'from-amber-500 to-rose-500',
            },
          ].map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="glass-card rounded-2xl p-6 hover:-translate-y-1 transition-transform duration-300 animate-fade-in-up"
                style={{ animationDelay: `${idx * 0.08}s` }}
              >
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${feat.color} text-white flex items-center justify-center mb-4 shadow-md`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-1.5">{feat.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{feat.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
            <Users className="w-5 h-5 text-teal-500" />
            <span>Ready to streamline your clinic? Choose your role and sign in now.</span>
          </div>
          <Link
            href="/auth/signin"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 transition-opacity"
          >
            <UserCheck className="w-4 h-4" /> Go to Sign In
          </Link>
        </div>
      </section>
    </div>
  );
}