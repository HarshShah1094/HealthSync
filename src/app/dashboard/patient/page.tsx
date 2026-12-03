'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Edit3,
  FileBadge,
  LayoutDashboard,
  Trash2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import PortalShell, { NavItem } from '@/app/components/PortalShell';
import { DashboardSkeleton } from '@/app/components/SkeletonLoader';
import { useToast } from '@/app/components/ToastContext';

interface PatientDetails {
  name: string;
  age: string;
  bloodGroup: string;
}

interface UserData {
  firstName: string;
  lastName: string;
  fullName: string;
  name?: string;
  email: string;
  role: string;
  age?: string;
  bloodGroup?: string;
}

interface Appointment {
  _id: string;
  preferredDate: string;
  preferredTime: string;
  status: string;
  doctorName?: string | null;
  patientName?: string;
  createdAt: string;
}

interface CaseNumber {
  caseNumber: string | null;
  exists: boolean;
  patientDetails?: PatientDetails;
}

const patientNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/patient', icon: LayoutDashboard },
  { label: 'Appointments', href: '/patient/appointments', icon: Calendar },
  { label: 'Book Appointment', href: '/patient/appointments/new', icon: CalendarPlus },
];

const STATUS_BADGE: Record<string, string> = {
  accepted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
  completed: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/80 dark:text-cyan-300',
  rejected: 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300',
  cancelled: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300',
};

export default function PatientDashboard() {
  const router = useRouter();
  const { showToast } = useToast();
  const [userName, setUserName] = useState('Patient');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [allRequests, setAllRequests] = useState<Appointment[]>([]);
  const [previousAppointments, setPreviousAppointments] = useState<Appointment[]>([]);
  const [caseNumber, setCaseNumber] = useState<CaseNumber | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const userEmail = localStorage.getItem('userEmail');
        if (!userEmail) {
          router.replace('/auth/signin');
          return;
        }

        const userResponse = await fetch(`/api/user?email=${encodeURIComponent(userEmail)}`, {
          credentials: 'include',
        });
        if (!userResponse.ok) throw new Error('Failed to fetch user data');

        const userData: UserData = await userResponse.json();
        const patientName = userData.fullName || userData.name || '';
        setUserName(userData.firstName || patientName || 'Patient');

        const caseNumberParams = new URLSearchParams();
        if (patientName) caseNumberParams.append('name', patientName);
        if (userData.age) caseNumberParams.append('age', userData.age);
        if (userData.bloodGroup) caseNumberParams.append('bloodGroup', userData.bloodGroup);

        const [requestsRes, previousRes, caseNumberRes] = await Promise.all([
          fetch(`/api/appointment-requests?email=${encodeURIComponent(userEmail)}`, {
            credentials: 'include',
          }),
          fetch(`/api/appointments/previous?email=${encodeURIComponent(userEmail)}`, {
            credentials: 'include',
          }),
          patientName
            ? fetch(`/api/prescriptions/patient-case?${caseNumberParams.toString()}`, {
                credentials: 'include',
              })
            : Promise.resolve(null),
        ]);

        if (!requestsRes.ok || !previousRes.ok || (caseNumberRes && !caseNumberRes.ok)) {
          throw new Error('Failed to fetch dashboard data');
        }

        const [requestsData, previousData, caseNumberData] = await Promise.all([
          requestsRes.json(),
          previousRes.json(),
          caseNumberRes ? caseNumberRes.json() : Promise.resolve({ caseNumber: null, exists: false }),
        ]);

        const list: Appointment[] = Array.isArray(requestsData) ? requestsData : [];
        setAllRequests(list);
        setAppointments(list.filter((a) => a.status === 'pending' || a.status === 'accepted'));
        setPreviousAppointments(Array.isArray(previousData) ? previousData : []);
        setCaseNumber(caseNumberData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [router]);

  const chartData = useMemo(() => {
    const counts = { Pending: 0, Accepted: 0, Completed: 0, Rejected: 0 };
    for (const item of allRequests) {
      if (item.status === 'pending') counts.Pending++;
      else if (item.status === 'accepted') counts.Accepted++;
      else if (item.status === 'completed') counts.Completed++;
      else if (item.status === 'rejected') counts.Rejected++;
    }
    return [
      { name: 'Pending', count: counts.Pending, color: '#f59e0b' },
      { name: 'Accepted', count: counts.Accepted, color: '#10b981' },
      { name: 'Completed', count: counts.Completed, color: '#06b6d4' },
      { name: 'Rejected', count: counts.Rejected, color: '#f43f5e' },
    ];
  }, [allRequests]);

  const formatDate = (value?: string) => {
    if (!value) return '-';
    const d = new Date(value);
    return isNaN(d.getTime()) ? value : d.toLocaleDateString('en-GB');
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      const response = await fetch(`/api/appointment-requests/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to cancel appointment');
      setAppointments((prev) => prev.filter((a) => a._id !== id));
      setAllRequests((prev) => prev.filter((a) => a._id !== id));
      showToast('Appointment cancelled successfully', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to cancel appointment', 'error');
    }
  };

  return (
    <PortalShell
      roleLabel="Patient Portal"
      userName={userName}
      navItems={patientNavItems}
      accentGradient="from-teal-500 via-cyan-500 to-indigo-600"
      headerExtra={
        <button
          type="button"
          onClick={() => router.push('/patient/appointments/new')}
          className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-teal-500 to-indigo-600 shadow-md shadow-cyan-500/20 hover:scale-105 transition-transform cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" />
          Book Visit
        </button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="max-w-3xl mx-auto glass-card rounded-2xl p-6 text-rose-600 dark:text-rose-400">
          {error}
        </div>
      ) : (
        <div className="max-w-7xl mx-auto space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-teal-500 to-cyan-600 shadow-lg shadow-teal-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Case Number</span>
                <FileBadge className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">
                {caseNumber?.exists ? caseNumber.caseNumber : 'Unassigned'}
              </div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-amber-500 to-orange-500 shadow-lg shadow-amber-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Pending</span>
                <Clock className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">
                {allRequests.filter((a) => a.status === 'pending').length}
              </div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Accepted</span>
                <CheckCircle2 className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">
                {allRequests.filter((a) => a.status === 'accepted').length}
              </div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Total Visits</span>
                <Calendar className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">{allRequests.length}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Medical History + Chart */}
            <div className="lg:col-span-5 space-y-6">
              <div className="glass-card rounded-2xl p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Medical Profile</h2>
                {caseNumber?.exists ? (
                  <div className="rounded-xl p-4 bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-950/40 dark:to-cyan-950/40 border border-teal-200/70 dark:border-teal-800 space-y-1.5">
                    <p className="font-bold text-teal-700 dark:text-teal-300">
                      Case #{caseNumber.caseNumber}
                    </p>
                    {caseNumber.patientDetails && (
                      <>
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          <strong>Name:</strong> {caseNumber.patientDetails.name}
                        </p>
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          <strong>Age:</strong> {caseNumber.patientDetails.age || 'N/A'} ·{' '}
                          <strong>Blood Group:</strong> {caseNumber.patientDetails.bloodGroup || 'N/A'}
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No prescription case number assigned yet.
                  </p>
                )}
              </div>

              <div className="glass-card rounded-2xl p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                  Appointment Overview
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                      <Tooltip />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Upcoming & Previous Appointments */}
            <div className="lg:col-span-7 space-y-6">
              <div className="glass-card rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Upcoming Appointments</h2>
                  <button
                    type="button"
                    onClick={() => router.push('/patient/appointments/new')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-teal-500 to-indigo-600 hover:scale-105 transition-transform cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" /> New Request
                  </button>
                </div>

                {appointments.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                    No upcoming appointments. Book your next visit!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {appointments.map((appointment) => (
                      <div
                        key={appointment._id}
                        className="rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3 hover:shadow-md transition-shadow"
                      >
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {appointment.doctorName ? `Dr. ${appointment.doctorName}` : 'Doctor: To be assigned'}
                          </p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {formatDate(appointment.preferredDate)} at {appointment.preferredTime}
                          </p>
                          <span
                            className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                              STATUS_BADGE[appointment.status] || STATUS_BADGE.pending
                            }`}
                          >
                            {appointment.status}
                          </span>
                        </div>

                        {appointment.status === 'pending' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => router.push(`/patient/appointments/${appointment._id}/edit`)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 hover:bg-indigo-100 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancel(appointment._id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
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
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Recent History</h2>
                {previousAppointments.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                    No previous appointments found.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {previousAppointments.map((appointment) => (
                      <div
                        key={appointment._id}
                        className="rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-800/50 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {appointment.doctorName ? `Dr. ${appointment.doctorName}` : 'Doctor: To be assigned'}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatDate(appointment.preferredDate)} at {appointment.preferredTime}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                            STATUS_BADGE[appointment.status] || STATUS_BADGE.pending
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
          </div>
        </div>
      )}
    </PortalShell>
  );
}