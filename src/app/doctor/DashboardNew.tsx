'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Calendar,
  Check,
  FilePlus2,
  LayoutDashboard,
  Pill,
  Search,
  UserPlus,
  Users,
  X,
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

interface PrescriptionMedicineItem {
  id?: string;
  name?: string;
  quantity?: number | string;
}

interface Prescription {
  _id: string;
  patientName: string;
  medicines: Array<PrescriptionMedicineItem | string>;
  diagnosis?: string;
  createdAt: string;
  age?: string;
  gender?: string;
  bloodGroup?: string;
  caseNumber?: string;
  disease?: string;
  notes?: string;
  date?: string;
  doctorName?: string;
}

interface Patient {
  id: string;
  _id?: string;
  name: string;
  age: string;
  gender: string;
  bloodGroup: string;
  caseNumber?: string;
  diagnoses?: string[];
  prescriptions?: Prescription[];
}

interface AppointmentApiItem {
  _id: string;
  patientName?: string;
  date?: string;
  time?: string;
}

interface AppointmentRequestApiItem {
  _id: string;
  patientName: string;
  preferredDate: string;
  preferredTime: string;
  createdAt?: string;
}

interface SearchResult {
  key: string;
  id: string;
  type: 'patient' | 'appointment';
  name?: string;
  age?: string;
  patient?: string;
  date?: string;
  time?: string;
}

interface Notification {
  _id?: string;
  id?: string;
  type: string;
  message: string;
  createdAt: string;
  time?: string;
  appointmentId?: string;
}

export const doctorNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/doctor', icon: LayoutDashboard },
  { label: 'Appointments', href: '/dashboard/doctor/appointments', icon: Calendar },
  { label: 'Add Patient', href: '/doctor/patients/new', icon: UserPlus },
  { label: 'Rx Studio', href: '/doctor/prescription', icon: FilePlus2 },
];

const CHART_COLORS = ['#6366f1', '#06b6d4', '#8b5cf6', '#10b981', '#f59e0b'];

export default function DashboardNew() {
  const router = useRouter();
  const { showToast } = useToast();
  const [userName, setUserName] = useState('Doctor');
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);

  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientResults, setPatientResults] = useState<Patient[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  const fetchNotificationsAndRequests = useCallback(async () => {
    try {
      let generalNotifications: Notification[] = [];
      try {
        const notificationsRes = await fetch('/api/notifications', { credentials: 'include' });
        if (notificationsRes.ok) {
          generalNotifications = await notificationsRes.json();
        }
      } catch {
        // Proceed without general notifications
      }

      const [appointmentsRes, prescriptionsRes] = await Promise.all([
        fetch('/api/appointment-requests?status=pending', { credentials: 'include' }),
        fetch('/api/prescriptions', { credentials: 'include' }),
      ]);

      if (!appointmentsRes.ok || !prescriptionsRes.ok) {
        throw new Error('Failed to load clinical data');
      }

      const pendingAppointments: AppointmentRequestApiItem[] = await appointmentsRes.json();
      const fetchedPrescriptions: Prescription[] = await prescriptionsRes.json();
      setPendingCount(Array.isArray(pendingAppointments) ? pendingAppointments.length : 0);
      setPrescriptions(Array.isArray(fetchedPrescriptions) ? fetchedPrescriptions : []);

      const now = new Date();
      const appointmentNotifications: Notification[] = pendingAppointments.map((appointment) => ({
        id: appointment._id,
        type: 'appointment_request',
        message: `Appointment request from ${appointment.patientName} on ${new Date(appointment.preferredDate).toLocaleDateString('en-GB')} at ${appointment.preferredTime}`,
        time: appointment.createdAt ? new Date(appointment.createdAt).toLocaleTimeString() : 'Just now',
        createdAt: appointment.createdAt || now.toISOString(),
        appointmentId: appointment._id,
      }));

      const prescriptionNotifications: Notification[] = fetchedPrescriptions.map((prescription) => ({
        id: `prescription-${prescription._id}`,
        type: 'prescription',
        message: `Rx issued for ${prescription.patientName}${prescription.disease ? ` (${prescription.disease})` : ''}`,
        time: prescription.createdAt ? new Date(prescription.createdAt).toLocaleTimeString() : 'Just now',
        createdAt: prescription.createdAt || now.toISOString(),
      }));

      const allNotifications = [
        ...generalNotifications.map((n) => ({
          ...n,
          id: n.id || n._id,
          type: n.type || 'general',
          time: n.time || 'Just now',
          createdAt: n.createdAt || now.toISOString(),
        })),
        ...appointmentNotifications,
        ...prescriptionNotifications,
      ]
        .filter((n) => now.getTime() - new Date(n.createdAt).getTime() <= 7 * 24 * 60 * 60 * 1000)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      setNotifications(allNotifications);
    } catch (err) {
      console.error('Failed to fetch doctor dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotificationsAndRequests();
    const interval = setInterval(fetchNotificationsAndRequests, 30000);
    return () => clearInterval(interval);
  }, [fetchNotificationsAndRequests]);

  useEffect(() => {
    const localEmail = localStorage.getItem('userEmail');
    const localName = localStorage.getItem('userName');
    const userRole = localStorage.getItem('userRole');

    if (!localEmail || userRole !== 'doctor') {
      router.replace('/auth/signin');
      return;
    }

    if (localName) setUserName(localName);

    const fetchUser = async () => {
      try {
        const res = await fetch(`/api/user?email=${encodeURIComponent(localEmail)}`, {
          credentials: 'include',
        });
        if (!res.ok) {
          if (res.status === 401 || res.status === 404) router.replace('/auth/signin');
          return;
        }
        const data = await res.json();
        if (data.name) {
          setUserName(data.name);
          localStorage.setItem('userName', data.name);
        }
      } catch {
        // keep cached name
      }
    };
    fetchUser();
  }, [router]);

  const handleGlobalSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setGlobalSearch(value);
    if (!value.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const [patientsRes, appointmentsRes] = await Promise.all([
        fetch(`/api/patients?search=${encodeURIComponent(value)}`, { credentials: 'include' }),
        fetch(`/api/appointments?search=${encodeURIComponent(value)}`, { credentials: 'include' }),
      ]);
      const patients: Patient[] = patientsRes.ok ? await patientsRes.json() : [];
      const appointments: AppointmentApiItem[] = appointmentsRes.ok ? await appointmentsRes.json() : [];

      setSearchResults([
        ...patients.map((p, idx) => ({
          key: `patient-${p.id || idx}`,
          id: String(p.id || ''),
          type: 'patient' as const,
          name: p.name,
          age: p.age,
        })),
        ...appointments.map((a) => ({
          key: `appointment-${a._id}`,
          id: String(a._id),
          type: 'appointment' as const,
          patient: a.patientName || 'Unknown',
          date: a.date ? new Date(a.date).toLocaleDateString('en-GB') : '-',
          time: a.time || '-',
        })),
      ]);
    } catch {
      setSearchResults([]);
    }
  };

  const handleRequestAction = async (appointmentId: string | undefined, status: 'accepted' | 'rejected') => {
    if (!appointmentId) return;

    setNotifications((prev) =>
      prev.filter((n) => !(n.type === 'appointment_request' && n.appointmentId === appointmentId))
    );
    setPendingCount((c) => Math.max(0, c - 1));

    try {
      const res = await fetch(`/api/appointment-requests/${appointmentId}`, {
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
      showToast(`Appointment request ${status}`, status === 'accepted' ? 'success' : 'info');
    } catch {
      showToast('Could not update appointment request', 'error');
      await fetchNotificationsAndRequests();
    }
  };

  const uniquePatients = useMemo(() => {
    const map = new Map<string, Patient>();
    for (const p of prescriptions) {
      const key = JSON.stringify([p.patientName, p.caseNumber || '']);
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          name: p.patientName,
          age: p.age || '-',
          gender: p.gender || '-',
          bloodGroup: p.bloodGroup || '-',
          caseNumber: p.caseNumber || '',
        });
      }
    }
    return Array.from(map.values());
  }, [prescriptions]);

  const diagnosisChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of prescriptions) {
      const label = (p.disease || '').trim() || 'General';
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
  }, [prescriptions]);

  const handlePatientSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPatientSearch(value);
    if (!value.trim()) {
      setPatientResults([]);
      return;
    }
    const q = value.toLowerCase();
    setPatientResults(
      uniquePatients.filter(
        (p) => p.name.toLowerCase().includes(q) || (p.caseNumber || '').toLowerCase().includes(q)
      )
    );
  };

  const handleSelectPatient = (patient: Patient) => {
    const patientPrescriptions = prescriptions.filter(
      (p) => p.patientName === patient.name && (p.caseNumber || '') === (patient.caseNumber || '')
    );

    setSelectedPatient({
      ...patient,
      diagnoses: Array.from(new Set(patientPrescriptions.map((p) => p.disease || '').filter(Boolean))),
      prescriptions: patientPrescriptions.map((pres) => ({
        ...pres,
        date: pres.date || (pres.createdAt ? new Date(pres.createdAt).toLocaleDateString('en-GB') : '-'),
        notes: pres.notes || '',
        disease: pres.disease || '',
      })),
    });
    setPatientSearch('');
    setPatientResults([]);
  };

  const handleSelectPatientByName = (name: string) => {
    const match = uniquePatients.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (match) handleSelectPatient(match);
    else setPatientSearch(name);
  };

  const searchBar = (
    <div className="relative w-full max-w-sm hidden sm:block">
      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
      <input
        type="search"
        placeholder="Quick search patients or visits..."
        value={globalSearch}
        onChange={handleGlobalSearch}
        className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
      {searchResults.length > 0 && (
        <div className="absolute top-11 left-0 right-0 glass-card rounded-2xl max-h-72 overflow-y-auto z-50 p-1.5">
          {searchResults.map((result) => (
            <button
              key={result.key}
              type="button"
              onClick={() => {
                if (result.type === 'patient' && result.name) {
                  handleSelectPatientByName(result.name);
                } else {
                  router.push('/dashboard/doctor/appointments');
                }
                setSearchResults([]);
                setGlobalSearch('');
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {result.type === 'patient' ? (
                <span>Patient: <strong>{result.name}</strong> {result.age ? `(Age: ${result.age})` : ''}</span>
              ) : (
                <span>Appointment: <strong>{result.patient}</strong> · {result.date} {result.time}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <PortalShell
      roleLabel="Doctor Portal"
      userName={userName}
      navItems={doctorNavItems}
      accentGradient="from-indigo-500 via-violet-500 to-cyan-500"
      headerExtra={searchBar}
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-7xl mx-auto space-y-6">
          {/* KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-amber-500 to-orange-500 shadow-lg shadow-amber-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Pending Requests</span>
                <Calendar className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">{pendingCount}</div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Prescriptions</span>
                <Pill className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">{prescriptions.length}</div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-teal-500 to-cyan-600 shadow-lg shadow-teal-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Tracked Patients</span>
                <Users className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">{uniquePatients.length}</div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">7-Day Alerts</span>
                <Bell className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">{notifications.length}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Patient History Lookup + Analytics */}
            <div className="lg:col-span-6 space-y-6">
              <div className="glass-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Patient Medical History
                  </h2>
                  <button
                    type="button"
                    onClick={() => router.push('/doctor/prescription')}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-500 to-cyan-500 hover:scale-105 transition-transform cursor-pointer"
                  >
                    + New Rx
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    placeholder="Search patient by name or CASE number..."
                    value={patientSearch}
                    onChange={handlePatientSearch}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  {patientResults.length > 0 && (
                    <div className="mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {patientResults.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectPatient(p)}
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                        >
                          {p.caseNumber ? (
                            <span className="font-mono text-xs px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mr-2">
                              {p.caseNumber}
                            </span>
                          ) : null}
                          <strong>{p.name}</strong> <span className="text-slate-500">(Age: {p.age})</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedPatient ? (
                  <div className="space-y-4 animate-fade-in-up">
                    <div className="flex items-start justify-between rounded-xl p-4 bg-gradient-to-r from-indigo-50 to-cyan-50 dark:from-indigo-950/50 dark:to-cyan-950/40 border border-indigo-200/60 dark:border-indigo-800">
                      <div className="space-y-1 text-sm">
                        <p className="font-bold text-base text-indigo-700 dark:text-indigo-300">
                          {selectedPatient.name}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          Case: <strong>{selectedPatient.caseNumber || 'Not Assigned'}</strong> · Age: {selectedPatient.age} · Blood: {selectedPatient.bloodGroup}
                        </p>
                        {selectedPatient.diagnoses && selectedPatient.diagnoses.length > 0 && (
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Diagnoses:</strong> {selectedPatient.diagnoses.join(', ')}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedPatient(null)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950 cursor-pointer"
                        aria-label="Close patient details"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {selectedPatient.prescriptions && selectedPatient.prescriptions.length > 0 && (
                      <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                        {selectedPatient.prescriptions.map((pres, idx) => (
                          <div
                            key={pres._id || idx}
                            className="rounded-xl p-3.5 border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-800/50 text-sm space-y-1"
                          >
                            <div className="flex justify-between font-semibold">
                              <span>{pres.disease || 'General Consultation'}</span>
                              <span className="text-xs text-slate-500">{pres.date || '-'}</span>
                            </div>
                            <p className="text-slate-600 dark:text-slate-300">
                              <strong>Medicines:</strong>{' '}
                              {Array.isArray(pres.medicines) && pres.medicines.length > 0
                                ? pres.medicines
                                    .map((med) =>
                                      typeof med === 'string'
                                        ? med
                                        : `${med.name || ''}${med.quantity ? ` x${med.quantity}` : ''}`
                                    )
                                    .join(', ')
                                : '-'}
                            </p>
                            {pres.notes && <p className="text-xs text-slate-500">Notes: {pres.notes}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
                    Search and select a patient to inspect their medical &amp; Rx history.
                  </p>
                )}
              </div>

              <div className="glass-card rounded-2xl p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                  Top Prescribed Conditions
                </h2>
                {diagnosisChartData.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                    No prescription analytics available yet.
                  </p>
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={diagnosisChartData}>
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                        <Tooltip />
                        <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                          {diagnosisChartData.map((entry, idx) => (
                            <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Notifications & Alerts */}
            <div className="lg:col-span-6">
              <div className="glass-card rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Live Notifications &amp; Requests
                  </h2>
                  <button
                    type="button"
                    onClick={() => router.push('/dashboard/doctor/appointments')}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    View all appointments →
                  </button>
                </div>

                {notifications.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">
                    No recent notifications.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[34rem] overflow-y-auto pr-1">
                    {notifications.map((n, idx) => (
                      <div
                        key={`${n.type}-${n.id || n._id || idx}`}
                        className="rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 flex-1 min-w-[200px]">
                          <span className="text-xl leading-none mt-0.5">
                            {n.type === 'prescription' && '💊'}
                            {n.type === 'appointment_request' && '📝'}
                            {n.type !== 'prescription' && n.type !== 'appointment_request' && '🔔'}
                          </span>
                          <div>
                            <p className="text-sm text-slate-800 dark:text-slate-100">{n.message}</p>
                            <span className="text-xs text-slate-400">{n.time}</span>
                          </div>
                        </div>

                        {n.type === 'appointment_request' && n.appointmentId && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRequestAction(n.appointmentId, 'accepted')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRequestAction(n.appointmentId, 'rejected')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500 text-white hover:bg-rose-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </div>
                        )}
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