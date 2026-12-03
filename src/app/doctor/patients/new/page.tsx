'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, FilePlus2, LayoutDashboard, UserPlus } from 'lucide-react';
import PortalShell, { NavItem } from '@/app/components/PortalShell';
import { useToast } from '@/app/components/ToastContext';

const doctorNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/doctor', icon: LayoutDashboard },
  { label: 'Appointments', href: '/dashboard/doctor/appointments', icon: Calendar },
  { label: 'Add Patient', href: '/doctor/patients/new', icon: UserPlus },
  { label: 'Rx Studio', href: '/doctor/prescription', icon: FilePlus2 },
];

export default function AddPatientPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    bloodGroup: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to add patient');
      }

      showToast('Patient added successfully!', 'success');
      setFormData({ name: '', age: '', gender: '', bloodGroup: '' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add patient.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalShell
      roleLabel="Doctor Portal"
      navItems={doctorNavItems}
      accentGradient="from-indigo-500 via-violet-500 to-cyan-500"
    >
      <div className="max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Add New Patient</h1>
          <button
            type="button"
            onClick={() => router.push('/dashboard/doctor')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium glass-card cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium mb-1">Full Name *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="age" className="block text-sm font-medium mb-1">Age</label>
                <input
                  type="number"
                  id="age"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label htmlFor="gender" className="block text-sm font-medium mb-1">Gender</label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="bloodGroup" className="block text-sm font-medium mb-1">Blood Group</label>
              <input
                type="text"
                id="bloodGroup"
                name="bloodGroup"
                placeholder="e.g. A+"
                value={formData.bloodGroup}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 shadow-lg shadow-indigo-500/25 disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Adding Patient...' : 'Add Patient'}
            </button>
          </form>
        </div>
      </div>
    </PortalShell>
  );
}