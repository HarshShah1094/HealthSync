'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Activity,
  Calendar,
  Download,
  FileSpreadsheet,
  History,
  ScrollText,
  Shield,
  Stethoscope,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import PortalShell, { NavItem } from '@/app/components/PortalShell';
import { DashboardSkeleton } from '@/app/components/SkeletonLoader';
import { useToast } from '@/app/components/ToastContext';

interface User {
  _id: string;
  name?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  role: string;
  createdAt: string;
  age?: string;
  gender?: string;
  bloodGroup?: string;
}

interface Appointment {
  _id: string;
  patientName: string;
  preferredDate: string;
  preferredTime: string;
  status: string;
  requestedBy: string;
  createdAt: string;
}

interface MedicineItem {
  name?: string;
  quantity?: string | number;
}

interface Prescription {
  _id: string;
  patientName: string;
  disease: string;
  medicines: Array<MedicineItem | string>;
  notes: string;
  date: string;
  createdAt: string;
}

interface AuditLog {
  action: string;
  details: string;
  timestamp: string;
  user: string;
}

interface ImportedUserRow {
  name?: string;
  fullName?: string;
  email?: string;
  role?: string;
  password?: string;
}

const adminNavItems: NavItem[] = [
  { label: 'Command Center', href: '/dashboard/admin', icon: Shield },
];

function getDisplayName(user: User): string {
  if (user.name && user.name.trim()) return user.name.trim();
  if (user.fullName && user.fullName.trim()) return user.fullName.trim();
  const combined = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  return combined || '-';
}

function formatMedicine(med: MedicineItem | string, includeQty: boolean): string {
  if (typeof med === 'string') return med;
  const name = med.name || '';
  if (includeQty && med.quantity !== undefined && med.quantity !== '') {
    return `${name} x${med.quantity}`;
  }
  return name;
}

const ROLE_COLORS: Record<string, string> = {
  admin: 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300',
  doctor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
  patient: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/80 dark:text-cyan-300',
};

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [showPatientHistoryModal, setShowPatientHistoryModal] = useState(false);
  const [selectedPatientForHistory, setSelectedPatientForHistory] = useState<User | null>(null);

  const logAuditAction = useCallback((action: string, details: string) => {
    const adminEmail = typeof window !== 'undefined' ? localStorage.getItem('userEmail') || 'admin' : 'admin';
    setAuditLogs((prev) => [
      { action, details, timestamp: new Date().toISOString(), user: adminEmail },
      ...prev,
    ]);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [usersResponse, appointmentsResponse, prescriptionsResponse] = await Promise.all([
        fetch('/api/users', { credentials: 'include' }),
        fetch('/api/appointment-requests?role=admin', { credentials: 'include' }),
        fetch('/api/prescriptions', { credentials: 'include' }),
      ]);

      if (!usersResponse.ok) throw new Error('Failed to fetch users');
      if (!appointmentsResponse.ok) throw new Error('Failed to fetch appointments');
      if (!prescriptionsResponse.ok) throw new Error('Failed to fetch prescriptions');

      const [usersData, appointmentsData, prescriptionsData] = await Promise.all([
        usersResponse.json(),
        appointmentsResponse.json(),
        prescriptionsResponse.json(),
      ]);

      setUsers(Array.isArray(usersData) ? usersData : []);
      setAppointments(Array.isArray(appointmentsData) ? appointmentsData : []);
      setPrescriptions(Array.isArray(prescriptionsData) ? prescriptionsData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    logAuditAction('view', 'Admin dashboard accessed');
    fetchData();
  }, [fetchData, logAuditAction]);

  const roleChartData = useMemo(() => {
    const counts = { Patient: 0, Doctor: 0, Admin: 0 };
    for (const u of users) {
      if (u.role === 'doctor') counts.Doctor++;
      else if (u.role === 'admin') counts.Admin++;
      else counts.Patient++;
    }
    return [
      { name: 'Patients', value: counts.Patient, color: '#06b6d4' },
      { name: 'Doctors', value: counts.Doctor, color: '#10b981' },
      { name: 'Admins', value: counts.Admin, color: '#f43f5e' },
    ];
  }, [users]);

  const appointmentChartData = useMemo(() => {
    const counts = { Pending: 0, Accepted: 0, Completed: 0, Rejected: 0 };
    for (const a of appointments) {
      if (a.status === 'pending') counts.Pending++;
      else if (a.status === 'accepted') counts.Accepted++;
      else if (a.status === 'completed') counts.Completed++;
      else if (a.status === 'rejected') counts.Rejected++;
    }
    return [
      { name: 'Pending', count: counts.Pending, color: '#f59e0b' },
      { name: 'Accepted', count: counts.Accepted, color: '#10b981' },
      { name: 'Completed', count: counts.Completed, color: '#6366f1' },
      { name: 'Rejected', count: counts.Rejected, color: '#f43f5e' },
    ];
  }, [appointments]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      setUpdatingUser(userId);
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role: newRole }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update user role');
      }

      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, role: newRole } : u)));
      logAuditAction('update', `Updated role for user ${userId} to ${newRole}`);
      showToast(`Role updated to ${newRole}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update role', 'error');
    } finally {
      setUpdatingUser(null);
    }
  };

  const exportToCSV = () => {
    const rows = users.map((u) => ({
      name: getDisplayName(u),
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
    }));
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `users_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    logAuditAction('export', 'CSV export of users');
    showToast('Users exported to CSV', 'success');
  };

  const exportToExcel = () => {
    const rows = users.map((u) => ({
      name: getDisplayName(u),
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Users');
    XLSX.writeFile(wb, `users_${new Date().toISOString().split('T')[0]}.xlsx`);
    logAuditAction('export', 'Excel export of users');
    showToast('Users exported to Excel', 'success');
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const results = Papa.parse<ImportedUserRow>(text, { header: true });
        const validUsers = results.data.filter((u) => u.email && (u.name || u.fullName));

        let importedCount = 0;
        for (const user of validUsers) {
          const res = await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(user),
          });
          if (res.ok) importedCount++;
        }

        await fetchData();
        logAuditAction('import', `Imported ${importedCount} of ${validUsers.length} users`);
        showToast(`Imported ${importedCount} of ${validUsers.length} users`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Error importing users', 'error');
      }
    };
    reader.readAsText(file);
  };

  const createBackup = () => {
    const backup = {
      users,
      appointments,
      timestamp: new Date().toISOString(),
      version: '1.0',
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    logAuditAction('backup', 'Created system backup');
    showToast('System backup downloaded', 'success');
  };

  const handleRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const backup = JSON.parse(e.target?.result as string) as {
          users?: ImportedUserRow[];
          appointments?: Record<string, unknown>[];
        };
        if (!backup.users || !Array.isArray(backup.users) || !backup.appointments || !Array.isArray(backup.appointments)) {
          throw new Error('Invalid backup file format');
        }

        for (const user of backup.users) {
          await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(user),
          });
        }
        for (const appointment of backup.appointments) {
          await fetch('/api/appointment-requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(appointment),
          });
        }

        await fetchData();
        logAuditAction('restore', 'Restored system from backup');
        showToast('System restored successfully', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Error restoring backup', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleViewPatientHistory = async (patient: User) => {
    try {
      const prescriptionsResponse = await fetch('/api/prescriptions', { credentials: 'include' });
      if (!prescriptionsResponse.ok) throw new Error('Failed to fetch prescriptions');
      const latestPrescriptions = await prescriptionsResponse.json();
      setPrescriptions(Array.isArray(latestPrescriptions) ? latestPrescriptions : []);
      setSelectedPatientForHistory(patient);
      setShowPatientHistoryModal(true);
      logAuditAction('view', `Viewed medical history for ${getDisplayName(patient)}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to fetch history', 'error');
    }
  };

  const getPatientPrescriptions = (patientName: string) => {
    const target = patientName.trim().toLowerCase();
    return prescriptions.filter((p) => (p.patientName || '').trim().toLowerCase() === target);
  };

  const exportAllPatientMedicalHistory = () => {
    if (prescriptions.length === 0) {
      showToast('No prescription history found to export.', 'info');
      logAuditAction('export', 'Attempted to export all patient history (no data)');
      return;
    }

    const dataToExport = prescriptions.map((prescription) => ({
      'Patient Name': prescription.patientName,
      Disease: prescription.disease,
      Medicines: Array.isArray(prescription.medicines)
        ? prescription.medicines.map((med) => formatMedicine(med, false)).join(', ')
        : '',
      Notes: prescription.notes,
      'Prescription Date': new Date(prescription.date || prescription.createdAt).toLocaleDateString('en-GB'),
      'Created At': new Date(prescription.createdAt).toLocaleString(),
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'All Patient History');
    XLSX.writeFile(wb, `all_patient_medical_history_${new Date().toISOString().split('T')[0]}.xlsx`);
    logAuditAction('export', 'Excel export of all patient medical history');
    showToast('Patient history exported to Excel', 'success');
  };

  return (
    <PortalShell
      roleLabel="Admin Center"
      userName="Administrator"
      navItems={adminNavItems}
      accentGradient="from-rose-500 via-amber-500 to-indigo-600"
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
            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Total Users</span>
                <Users className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">{users.length}</div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Doctors</span>
                <Stethoscope className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">
                {users.filter((u) => u.role === 'doctor').length}
              </div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Appointments</span>
                <Calendar className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">{appointments.length}</div>
            </div>

            <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-rose-500 to-amber-500 shadow-lg shadow-rose-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Prescriptions</span>
                <Activity className="w-5 h-5 opacity-85" />
              </div>
              <div className="text-2xl font-bold mt-2">{prescriptions.length}</div>
            </div>
          </div>

          {/* Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card rounded-2xl p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">User Role Distribution</h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={roleChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={4}
                    >
                      {roleChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-300 mt-2">
                {roleChartData.map((r) => (
                  <span key={r.name} className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                    {r.name}: {r.value}
                  </span>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Appointment Pipeline</h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={appointmentChartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <Tooltip />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {appointmentChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Data Management Toolbar */}
          <div className="glass-card rounded-2xl p-4 flex flex-wrap gap-2.5">
            <button type="button" onClick={exportToCSV} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button type="button" onClick={exportToExcel} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import CSV
              <input type="file" accept=".csv" onChange={handleFileImport} className="hidden" />
            </label>
            <button type="button" onClick={createBackup} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Backup JSON
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Restore JSON
              <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
            </label>
            <button type="button" onClick={exportAllPatientMedicalHistory} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 cursor-pointer">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Export Patient History
            </button>
            <button type="button" onClick={() => setShowAuditLogs(!showAuditLogs)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-white dark:bg-slate-700 cursor-pointer ml-auto">
              <ScrollText className="w-3.5 h-3.5" /> {showAuditLogs ? 'Hide Audit Logs' : 'Show Audit Logs'}
            </button>
          </div>

          {/* Audit Logs */}
          {showAuditLogs && (
            <div className="glass-card rounded-2xl p-6 animate-fade-in-up">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Session Audit Logs</h2>
              <div className="max-h-64 overflow-y-auto overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-4">Timestamp</th>
                      <th className="py-2 pr-4">Action</th>
                      <th className="py-2">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {auditLogs.map((log, index) => (
                      <tr key={index}>
                        <td className="py-2 pr-4 whitespace-nowrap text-slate-500">
                          {new Date(log.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                        </td>
                        <td className="py-2 pr-4 font-semibold capitalize">{log.action}</td>
                        <td className="py-2">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* User Management Table */}
          <div className="glass-card rounded-2xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">User Management</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 pr-4">Email</th>
                    <th className="py-3 pr-4">Role</th>
                    <th className="py-3 pr-4">Joined</th>
                    <th className="py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((user) => (
                    <tr key={user._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 pr-4 font-medium">{getDisplayName(user)}</td>
                      <td className="py-3 pr-4 text-slate-500 dark:text-slate-400">{user.email}</td>
                      <td className="py-3 pr-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${ROLE_COLORS[user.role] || ROLE_COLORS.patient}`}>
                          {user.role || 'patient'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-500">{new Date(user.createdAt).toLocaleDateString('en-GB')}</td>
                      <td className="py-3 flex items-center gap-2">
                        <select
                          value={user.role}
                          onChange={(e) => handleRoleChange(user._id, e.target.value)}
                          disabled={updatingUser === user._id}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium cursor-pointer"
                        >
                          <option value="patient">Patient</option>
                          <option value="doctor">Doctor</option>
                          <option value="admin">Admin</option>
                        </select>
                        {user.role === 'patient' && (
                          <button
                            type="button"
                            onClick={() => handleViewPatientHistory(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" /> History
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Appointments */}
          <div className="glass-card rounded-2xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Recent Appointments</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {appointments.slice(0, 6).map((appointment) => (
                <div
                  key={appointment._id}
                  className="rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-800/50 flex justify-between items-start gap-3"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{appointment.patientName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(appointment.preferredDate).toLocaleDateString('en-GB')} at {appointment.preferredTime}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">{appointment.requestedBy}</p>
                  </div>
                  <span className="text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                    {appointment.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Patient History Modal */}
      {showPatientHistoryModal && selectedPatientForHistory && (
        <div className="fixed inset-0 z-[1500] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-6 max-w-xl w-full max-h-[88vh] overflow-y-auto animate-fade-in-up space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Patient Medical History</h2>
              <button
                type="button"
                onClick={() => {
                  setShowPatientHistoryModal(false);
                  setSelectedPatientForHistory(null);
                }}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl p-4 bg-slate-100/80 dark:bg-slate-800/60 text-sm space-y-1">
              <p><strong>Name:</strong> {getDisplayName(selectedPatientForHistory)}</p>
              <p><strong>Email:</strong> {selectedPatientForHistory.email}</p>
              <p><strong>Age:</strong> {selectedPatientForHistory.age || 'N/A'} · <strong>Gender:</strong> {selectedPatientForHistory.gender || 'N/A'}</p>
              <p><strong>Blood Group:</strong> {selectedPatientForHistory.bloodGroup || 'N/A'}</p>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Prescriptions</h3>
              {getPatientPrescriptions(getDisplayName(selectedPatientForHistory)).length === 0 ? (
                <p className="text-sm text-slate-500">No prescriptions found for this patient.</p>
              ) : (
                getPatientPrescriptions(getDisplayName(selectedPatientForHistory)).map((prescription) => (
                  <div
                    key={prescription._id}
                    className="rounded-xl p-4 border border-slate-200 dark:border-slate-700 space-y-1 text-sm"
                  >
                    <p><strong>Date:</strong> {new Date(prescription.date || prescription.createdAt).toLocaleDateString('en-GB')}</p>
                    <p>
                      <strong>Medicines:</strong>{' '}
                      {Array.isArray(prescription.medicines)
                        ? prescription.medicines.map((med) => formatMedicine(med, true)).join(', ')
                        : '-'}
                    </p>
                    {prescription.disease && <p><strong>Diagnosis:</strong> {prescription.disease}</p>}
                    {prescription.notes && <p className="text-slate-500"><strong>Notes:</strong> {prescription.notes}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}