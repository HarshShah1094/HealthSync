'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, CalendarPlus, Edit3, LayoutDashboard, Trash2 } from 'lucide-react';
import PortalShell, { NavItem } from '@/app/components/PortalShell';
import { DashboardSkeleton } from '@/app/components/SkeletonLoader';
import { useToast } from '@/app/components/ToastContext';

interface AppointmentRequest {
  _id: string;
  patientName: string;
  preferredDate: string;
  preferredTime: string;
  doctorName?: string | null;
  notes?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';
}

const patientNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/patient', icon: LayoutDashboard },
  { label: 'Appointments', href: '/patient/appointments', icon: Calendar },
  { label: 'Book Appointment', href: '/patient/appointments/new', icon: CalendarPlus },
];

const STATUS_COLORS: Record<string, string> = {
  accepted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
  completed: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/80 dark:text-cyan-300',
  rejected: 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300',
  cancelled: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300',
};

export default function PatientAppointmentsPage() {
  const [appointmentRequests, setAppointmentRequests] = useState<AppointmentRequest[]>([]);
  const [previousAppointments, setPreviousAppointments] = useState<AppointmentRequest[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    const fetchAppointments = async () => {
      const userEmail = localStorage.getItem('userEmail');
      if (!userEmail) {
        router.replace('/auth/signin');
        return;
      }

      try {
        const [requestsRes, previousRes] = await Promise.all([
          fetch(`/api/appointment-requests?email=${encodeURIComponent(userEmail)}`, {
            credentials: 'include',
          }),
          fetch(`/api/appointments/previous?email=${encodeURIComponent(userEmail)}`, {
            credentials: 'include',
          }),
        ]);

        if (!requestsRes.ok || !previousRes.ok) {
          throw new Error('Failed to fetch appointments.');
        }

        const [requestsData, previousData] = await Promise.all([
          requestsRes.json(),
          previousRes.json(),
        ]);

        setAppointmentRequests(Array.isArray(requestsData) ? requestsData : []);
        setPreviousAppointments(Array.isArray(previousData) ? previousData : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred.');
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [router]);

  const formatDate = (value?: string) => {
    if (!value) return '-';
    const d = new Date(value);
    return isNaN(d.getTime()) ? value : d.toLocaleDateString('en-GB');
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Cancel this appointment request?')) return;
    try {
      const res = await fetch(`/api/appointment-requests/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to cancel appointment');
      setAppointmentRequests((prev) => prev.filter((r) => r._id !== id));
      setPreviousAppointments((prev) => prev.filter((r) => r._id !== id));
      showToast('Appointment cancelled', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to cancel', 'error');
    }
  };

  const filteredRequests =
    filter === 'all' ? appointmentRequests : appointmentRequests.filter((r) => r.status === filter);

  return (
    <PortalShell
      roleLabel="Patient Portal"
      navItems={patientNavItems}
      accentGradient="from-teal-500 via-cyan-500 to-indigo-600"
      headerExtra={
        <button
          type="button"
          onClick={() => router.push('/patient/appointments/new')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-teal-500 to-indigo-600 shadow-md hover:scale-105 transition-transform cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" />
          Book New
        </button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Your Appointments</h1>
            <div className="flex flex-wrap gap-2">
              {['all', 'pending', 'accepted', 'completed', 'rejected'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer ${
                    filter === tab
                      ? 'bg-gradient-to-r from-teal-500 to-indigo-600 text-white shadow'
                      : 'glass-card text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="glass-card rounded-2xl p-4 text-rose-600 dark:text-rose-400">{error}</div>
          )}

          <div className="glass-card rounded-2xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">All Appointment Requests</h2>
            {filteredRequests.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                No appointment requests found for this filter.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredRequests.map((req) => (
                  <div
                    key={req._id}
                    className="rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-800/50 flex flex-wrap justify-between items-center gap-4"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-900 dark:text-white">{req.patientName}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(req.preferredDate)} at {req.preferredTime}
                      </p>
                      {req.notes && <p className="text-xs text-slate-600 dark:text-slate-300">Notes: {req.notes}</p>}
                      <span
                        className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                          STATUS_COLORS[req.status] || STATUS_COLORS.pending
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    {req.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => router.push(`/patient/appointments/${req._id}/edit`)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancel(req._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card rounded-2xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Recent 5 Appointments</h2>
            {previousAppointments.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">You have no recent appointments.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {previousAppointments.map((appointment) => (
                  <div
                    key={appointment._id}
                    className="rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-800/50 space-y-1"
                  >
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {appointment.doctorName ? `Dr. ${appointment.doctorName}` : 'Doctor: To be assigned'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(appointment.preferredDate)} at {appointment.preferredTime}
                    </p>
                    <span
                      className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                        STATUS_COLORS[appointment.status] || STATUS_COLORS.pending
                      }`}
                    >
                      {appointment.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </PortalShell>
  );
}