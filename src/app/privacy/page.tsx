import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { ThemeToggleButton } from '../components/ThemeContext';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50/40 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30 py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-teal-600">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <ThemeToggleButton />
        </div>

        <div className="glass-card rounded-3xl p-8 space-y-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-500 to-indigo-600 text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            HealthSync collects only the account, appointment, and prescription details required to provide healthcare workflow services.
          </p>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            Access to patient records is restricted to authorized users and protected by authenticated HTTP-only JWT sessions.
          </p>
        </div>
      </div>
    </div>
  );
}