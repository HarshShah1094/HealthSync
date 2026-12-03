'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, FilePlus2, LayoutDashboard, Plus, Trash2, UserPlus } from 'lucide-react';
import PortalShell, { NavItem } from '@/app/components/PortalShell';
import { DashboardSkeleton } from '@/app/components/SkeletonLoader';
import { useToast } from '@/app/components/ToastContext';

interface AppointmentDetails {
  _id: string;
  patientName: string;
  patientAge: string;
  patientGender: string;
  patientBloodGroup: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  status: string;
  requestedBy: string;
  createdAt: string;
}

interface Medicine {
  name: string;
  quantity: string;
}

const doctorNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/doctor', icon: LayoutDashboard },
  { label: 'Appointments', href: '/dashboard/doctor/appointments', icon: Calendar },
  { label: 'Add Patient', href: '/doctor/patients/new', icon: UserPlus },
  { label: 'Rx Studio', href: '/doctor/prescription', icon: FilePlus2 },
];

export default function AppointmentDetailsPage({ params }: { params: Promise<{ requestId: string }> }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [appointment, setAppointment] = useState<AppointmentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prescription, setPrescription] = useState({
    disease: '',
    medicines: [] as Medicine[],
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newMedicine, setNewMedicine] = useState({ name: '', quantity: '' });
  const [requestId, setRequestId] = useState<string>('');

  useEffect(() => {
    const fetchAppointmentDetails = async () => {
      try {
        const { requestId: id } = await params;
        setRequestId(id);
        const response = await fetch(`/api/appointment-requests/${id}`, {
          credentials: 'include',
        });
        if (!response.ok) throw new Error('Failed to fetch appointment details');
        const data = await response.json();
        setAppointment(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchAppointmentDetails();
  }, [params]);

  const handleAddMedicine = () => {
    if (newMedicine.name.trim() && newMedicine.quantity.trim()) {
      setPrescription((prev) => ({
        ...prev,
        medicines: [...prev.medicines, { name: newMedicine.name.trim(), quantity: newMedicine.quantity.trim() }],
      }));
      setNewMedicine({ name: '', quantity: '' });
    }
  };

  const handleRemoveMedicine = (index: number) => {
    setPrescription((prev) => ({
      ...prev,
      medicines: prev.medicines.filter((_, i) => i !== index),
    }));
  };

  const handlePrescriptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/prescriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          patientName: appointment?.patientName,
          age: appointment?.patientAge,
          gender: appointment?.patientGender,
          bloodGroup: appointment?.patientBloodGroup,
          doctorName: localStorage.getItem('userName') || 'Doctor',
          date: new Date().toISOString(),
          disease: prescription.disease,
          notes: prescription.notes,
          medicines: prescription.medicines,
        }),
      });

      if (!response.ok) throw new Error('Failed to save prescription');

      const statusRes = await fetch(`/api/appointment-requests/${requestId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: 'completed' }),
      });

      if (!statusRes.ok) throw new Error('Prescription saved, but failed to complete appointment');

      showToast('Prescription saved & appointment completed!', 'success');
      router.push('/dashboard/doctor/appointments');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save prescription', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PortalShell
      roleLabel="Doctor Portal"
      navItems={doctorNavItems}
      accentGradient="from-indigo-500 via-violet-500 to-cyan-500"
    >
      {loading ? (
        <DashboardSkeleton />
      ) : error || !appointment ? (
        <div className="max-w-3xl mx-auto glass-card rounded-2xl p-6 text-rose-600 dark:text-rose-400">
          {error || 'Appointment not found'}
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Appointment Details</h1>
            <button
              type="button"
              onClick={() => router.push('/dashboard/doctor/appointments')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium glass-card cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="glass-card rounded-2xl p-6 space-y-2 text-sm">
              <h2 className="text-base font-bold text-indigo-600 dark:text-indigo-400 mb-3">Patient Information</h2>
              <p><strong>Name:</strong> {appointment.patientName}</p>
              <p><strong>Age:</strong> {appointment.patientAge || 'N/A'}</p>
              <p><strong>Gender:</strong> {appointment.patientGender || 'N/A'}</p>
              <p><strong>Blood Group:</strong> {appointment.patientBloodGroup || 'N/A'}</p>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-2 text-sm">
              <h2 className="text-base font-bold text-cyan-600 dark:text-cyan-400 mb-3">Visit Details</h2>
              <p><strong>Date:</strong> {new Date(appointment.preferredDate).toLocaleDateString('en-GB')}</p>
              <p><strong>Time:</strong> {appointment.preferredTime}</p>
              <p><strong>Status:</strong> <span className="capitalize font-semibold">{appointment.status}</span></p>
              <p><strong>Requested On:</strong> {new Date(appointment.createdAt).toLocaleDateString('en-GB')}</p>
              {appointment.notes && <p><strong>Notes:</strong> {appointment.notes}</p>}
            </div>
          </div>

          {appointment.status === 'accepted' && (
            <div className="glass-card rounded-3xl p-6 sm:p-8">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Add Prescription</h2>
              <form onSubmit={handlePrescriptionSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Disease / Condition *</label>
                  <input
                    type="text"
                    value={prescription.disease}
                    onChange={(e) => setPrescription((prev) => ({ ...prev, disease: e.target.value }))}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Medicines</label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newMedicine.name}
                      onChange={(e) => setNewMedicine((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Medicine name"
                      className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                    />
                    <input
                      type="text"
                      value={newMedicine.quantity}
                      onChange={(e) => setNewMedicine((prev) => ({ ...prev, quantity: e.target.value }))}
                      placeholder="Qty (e.g. 10)"
                      className="w-32 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                    />
                    <button
                      type="button"
                      onClick={handleAddMedicine}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>

                  {prescription.medicines.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {prescription.medicines.map((med, index) => (
                        <div key={index} className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/70 text-sm">
                          <span><strong>{med.name}</strong> · {med.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveMedicine(index)}
                            className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Additional Notes</label>
                  <textarea
                    rows={3}
                    value={prescription.notes}
                    onChange={(e) => setPrescription((prev) => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save Prescription & Complete Visit'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </PortalShell>
  );
}