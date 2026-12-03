'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, CalendarPlus, LayoutDashboard } from 'lucide-react';
import PortalShell, { NavItem } from '@/app/components/PortalShell';
import { DashboardSkeleton } from '@/app/components/SkeletonLoader';
import { useToast } from '@/app/components/ToastContext';

const patientNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/patient', icon: LayoutDashboard },
  { label: 'Appointments', href: '/patient/appointments', icon: Calendar },
  { label: 'Book Appointment', href: '/patient/appointments/new', icon: CalendarPlus },
];

export default function EditAppointmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [requestId, setRequestId] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadRequest = async () => {
      try {
        const { id } = await params;
        setRequestId(id);
        const res = await fetch(`/api/appointment-requests/${id}`, {
          credentials: 'include',
        });
        if (!res.ok) throw new Error('Failed to load appointment request');
        const data = await res.json();
        setPreferredDate(data.preferredDate || '');
        setPreferredTime(data.preferredTime || '');
        setNotes(data.notes || '');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load appointment', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadRequest();
  }, [params, showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/appointment-requests/${requestId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ preferredDate, preferredTime, notes }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update appointment');
      }
      showToast('Appointment updated!', 'success');
      router.push('/dashboard/patient');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update appointment', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalShell
      roleLabel="Patient Portal"
      navItems={patientNavItems}
      accentGradient="from-teal-500 via-cyan-500 to-indigo-600"
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-xl mx-auto">
          <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Edit Appointment Request</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="preferredDate" className="block text-sm font-medium mb-1">Preferred Date</label>
                <input
                  id="preferredDate"
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label htmlFor="preferredTime" className="block text-sm font-medium mb-1">Preferred Time</label>
                <input
                  id="preferredTime"
                  type="time"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label htmlFor="notes" className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  id="notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl font-semibold text-white bg-gradient-to-r from-teal-500 to-indigo-600 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/patient')}
                  className="px-5 py-2.5 rounded-xl font-semibold glass-card text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}