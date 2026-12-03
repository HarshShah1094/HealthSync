'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Check, Eye, FilePlus2, LayoutDashboard, UserPlus, X } from 'lucide-react';
import PortalShell, { NavItem } from '@/app/components/PortalShell';
import { DashboardSkeleton } from '@/app/components/SkeletonLoader';
import { useToast } from '@/app/components/ToastContext';

interface AppointmentRequest {
  _id: string;
  patientName: string;
  preferredDate: string;
  preferredTime: string;
  status: 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';
  requestedBy: string;
  notes?: string;
}

const doctorNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/doctor', icon: LayoutDashboard },
  { label: 'Appointments', href: '/dashboard/doctor/appointments', icon: Calendar },
  { label: 'Add Patient', href: '/doctor/patients/new', icon: UserPlus },
  { label: 'Rx Studio', href: '/doctor/prescription', icon: FilePlus2 },
];

const STATUS_BADGE: Record<string, string> = {
  accepted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
  completed: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/80 dark:text-cyan-300',
  rejected: 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300',
  cancelled: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300',
};

export default function AppointmentsPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<AppointmentRequest[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadRequests = async () => {
      try {
        const res = await fetch('/api/appointment-requests', { credentials: 'include' });
        if (!res.ok) throw new Error('Failed to load appointments');
        const data = await res.json();
        setRequests(Array.isArray(data) ? data : []);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load appointments', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadRequests();
  }, [showToast]);

  const updateStatus = async (id: string, status: 'accepted' | 'rejected') => {
    try {
      const res = await fetch(`/api/appointment-requests/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          status,
          doctorName: localStorage.getItem('userName') || undefined,
          doctorEmail: localStorage.getItem('userEmail') || undefined,
        }),
      });
      if (!res.ok) throw new Error('Failed to update appointment');
      setRequests((prev) => prev.map((r) => (r._id === id ? { ...r, status } : r)));
      showToast(`Request ${status}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  };

  const filtered = filter === 'all' ? requests : requests.filter((r) => r.status === filter);

  return (
    <PortalShell
      roleLabel="Doctor Portal"
      navItems={doctorNavItems}
      accentGradient="from-indigo-500 via-violet-500 to-cyan-500"
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Doctor Appointments</h1>
            <div className="flex flex-wrap gap-2">
              {['all', 'pending', 'accepted', 'completed', 'rejected'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer ${
                    filter === tab
                      ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow'
                      : 'glass-card text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center text-slate-500 dark:text-slate-400">
              No appointments found.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((req) => (
                <div
                  key={req._id}
                  className="glass-card rounded-2xl p-5 flex flex-wrap justify-between items-center gap-4"
                >
                  <div className="space-y-1">
                    <p className="font-bold text-lg text-slate-900 dark:text-white">{req.patientName}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {new Date(req.preferredDate).toLocaleDateString('en-GB')} at {req.preferredTime} · {req.requestedBy}
                    </p>
                    <span
                      className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                        STATUS_BADGE[req.status] || STATUS_BADGE.pending
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {req.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateStatus(req._id, 'accepted')}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStatus(req._id, 'rejected')}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500 text-white hover:bg-rose-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => router.push(`/dashboard/doctor/appointments/${req._id}`)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-500 to-violet-600 text-white hover:scale-105 transition-transform cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PortalShell>
  );
}