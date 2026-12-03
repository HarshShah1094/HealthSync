'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, CalendarPlus, LayoutDashboard } from 'lucide-react';
import PortalShell, { NavItem } from '@/app/components/PortalShell';
import { useToast } from '@/app/components/ToastContext';

const patientNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/patient', icon: LayoutDashboard },
  { label: 'Appointments', href: '/patient/appointments', icon: Calendar },
  { label: 'Book Appointment', href: '/patient/appointments/new', icon: CalendarPlus },
];

export default function BookAppointmentPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    patientName: '',
    patientAge: '',
    patientGender: '',
    patientBloodGroup: '',
    preferredDate: '',
    preferredTime: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userEmail = localStorage.getItem('userEmail');
    if (!userEmail) {
      router.replace('/auth/signin');
      return;
    }

    if (!formData.patientName || !formData.preferredDate || !formData.preferredTime) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/appointment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...formData, requestedBy: userEmail }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to request appointment');
      }

      showToast('Appointment request submitted successfully!', 'success');
      setFormData({
        patientName: '',
        patientAge: '',
        patientGender: '',
        patientBloodGroup: '',
        preferredDate: '',
        preferredTime: '',
        notes: '',
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit request.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalShell
      roleLabel="Patient Portal"
      navItems={patientNavItems}
      accentGradient="from-teal-500 via-cyan-500 to-indigo-600"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Book New Appointment</h1>
          <button
            type="button"
            onClick={() => router.push('/dashboard/patient')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium glass-card text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Patient Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="patientName" className="block text-sm font-medium mb-1">Patient Name *</label>
                <input
                  type="text"
                  id="patientName"
                  name="patientName"
                  value={formData.patientName}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label htmlFor="patientAge" className="block text-sm font-medium mb-1">Age</label>
                <input
                  type="number"
                  id="patientAge"
                  name="patientAge"
                  value={formData.patientAge}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label htmlFor="patientGender" className="block text-sm font-medium mb-1">Gender</label>
                <select
                  id="patientGender"
                  name="patientGender"
                  value={formData.patientGender}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="patientBloodGroup" className="block text-sm font-medium mb-1">Blood Group</label>
                <input
                  type="text"
                  id="patientBloodGroup"
                  name="patientBloodGroup"
                  placeholder="e.g. O+"
                  value={formData.patientBloodGroup}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            <h2 className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 pt-2">
              Schedule &amp; Notes
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="preferredDate" className="block text-sm font-medium mb-1">Preferred Date *</label>
                <input
                  type="date"
                  id="preferredDate"
                  name="preferredDate"
                  value={formData.preferredDate}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label htmlFor="preferredTime" className="block text-sm font-medium mb-1">Preferred Time *</label>
                <input
                  type="time"
                  id="preferredTime"
                  name="preferredTime"
                  value={formData.preferredTime}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="notes" className="block text-sm font-medium mb-1">Notes (Optional)</label>
              <textarea
                id="notes"
                name="notes"
                rows={3}
                placeholder="Describe symptoms or reason for visit..."
                value={formData.notes}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-600 animate-gradient-flow shadow-lg shadow-cyan-500/25 hover:scale-[1.01] disabled:opacity-60 cursor-pointer transition-all"
            >
              {loading ? 'Submitting Request...' : 'Submit Appointment Request'}
            </button>
          </form>
        </div>
      </div>
    </PortalShell>
  );
}