'use client';

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  FilePlus2,
  LayoutDashboard,
  Minus,
  Pill,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import PortalShell, { NavItem } from '@/app/components/PortalShell';
import { useToast } from '@/app/components/ToastContext';

interface Medicine {
  id?: string;
  name: string;
  price?: number | string;
  manufacturer_name?: string;
  pack_size_label?: string;
  short_composition1?: string;
  short_composition2?: string;
}

interface PrescriptionMedicine {
  medicine: Medicine;
  quantity: number;
}

interface PrescriptionData {
  patientName: string;
  age: string;
  gender: string;
  bloodGroup: string;
  doctorName: string;
  date: string;
  disease: string;
  notes: string;
  caseNumber: string;
  medicines: Array<{
    id: string;
    name: string;
    quantity: number;
  }>;
  createdAt: Date;
}

interface ExistingPrescriptionRecord {
  caseNumber?: string;
  age?: string;
  gender?: string;
  bloodGroup?: string;
}

const doctorNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/doctor', icon: LayoutDashboard },
  { label: 'Appointments', href: '/dashboard/doctor/appointments', icon: Calendar },
  { label: 'Add Patient', href: '/doctor/patients/new', icon: UserPlus },
  { label: 'Rx Studio', href: '/doctor/prescription', icon: FilePlus2 },
];

const bloodGroups = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function PrescriptionPage() {
  const { showToast } = useToast();
  const [patientName, setPatientName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Medicine[]>([]);
  const [prescriptionMedicines, setPrescriptionMedicines] = useState<PrescriptionMedicine[]>([]);
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [doctorName, setDoctorName] = useState('Doctor');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bloodGroup, setBloodGroup] = useState('');
  const [disease, setDisease] = useState('');
  const [customMedicineName, setCustomMedicineName] = useState('');
  const [customMedicineQuantity, setCustomMedicineQuantity] = useState(1);
  const [caseNumber, setCaseNumber] = useState<string>('');
  const [isExistingPatient, setIsExistingPatient] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const storedName = localStorage.getItem('userName');
    if (storedName) setDoctorName(storedName);

    fetch('/filtered_medicines.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load medicines');
        return res.json();
      })
      .then((meds: Medicine[]) => setMedicines(Array.isArray(meds) ? meds : []))
      .catch((err) => console.error('Error loading medicines:', err));
  }, []);

  useEffect(() => {
    if (searchTerm.trim().length < 1) {
      setSearchResults([]);
      return;
    }
    const q = searchTerm.toLowerCase();
    setSearchResults(
      medicines.filter((med) => med.name && med.name.toLowerCase().includes(q)).slice(0, 25)
    );
  }, [searchTerm, medicines]);

  useEffect(() => {
    const trimmed = patientName.trim();
    if (!trimmed) {
      setCaseNumber('');
      setIsExistingPatient(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `/api/prescriptions?patientName=${encodeURIComponent(trimmed)}`,
          { credentials: 'include', signal: controller.signal }
        );
        if (!res.ok) throw new Error('Failed to check patient');
        const matched: ExistingPrescriptionRecord[] = await res.json();

        if (Array.isArray(matched) && matched.length > 0 && matched[0].caseNumber) {
          setCaseNumber(matched[0].caseNumber);
          setIsExistingPatient(true);
          if (!age && matched[0].age) setAge(matched[0].age);
          if (!gender && matched[0].gender) setGender(matched[0].gender);
          if (!bloodGroup && matched[0].bloodGroup) setBloodGroup(matched[0].bloodGroup);
          return;
        }

        const lastRes = await fetch('/api/prescriptions/last-case-number', {
          credentials: 'include',
          signal: controller.signal,
        });
        if (!lastRes.ok) throw new Error('Failed to get last case number');
        const lastData: { lastCaseNumber?: string } = await lastRes.json();
        const match = String(lastData.lastCaseNumber || 'CASE0000').match(/^CASE(\d+)$/i);
        const nextNum = (match ? parseInt(match[1], 10) : 0) + 1;
        setCaseNumber(`CASE${nextNum.toString().padStart(4, '0')}`);
        setIsExistingPatient(false);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setCaseNumber('');
          setIsExistingPatient(false);
        }
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [patientName, age, gender, bloodGroup]);

  const getMedKey = (med: Medicine) => med.id || med.name;

  const handleMedicineSelect = (medicine: Medicine) => {
    const key = getMedKey(medicine);
    setPrescriptionMedicines((prev) => {
      const idx = prev.findIndex((pm) => getMedKey(pm.medicine) === key);
      if (idx !== -1) {
        return prev.map((pm, i) => (i === idx ? { ...pm, quantity: pm.quantity + 1 } : pm));
      }
      return [...prev, { medicine, quantity: 1 }];
    });
    setSearchTerm('');
    setSearchResults([]);
  };

  const removeMedicine = (key: string) => {
    setPrescriptionMedicines((prev) => {
      const idx = prev.findIndex((pm) => getMedKey(pm.medicine) === key);
      if (idx === -1) return prev;
      if (prev[idx].quantity > 1) {
        return prev.map((pm, i) => (i === idx ? { ...pm, quantity: pm.quantity - 1 } : pm));
      }
      return prev.filter((pm) => getMedKey(pm.medicine) !== key);
    });
  };

  const savePrescription = async (): Promise<boolean> => {
    if (!patientName.trim() || !age.trim() || !gender.trim() || !doctorName.trim() || !date.trim() || !caseNumber.trim()) {
      showToast('Please fill all required fields.', 'error');
      return false;
    }
    if (prescriptionMedicines.length === 0) {
      showToast('Please add at least one medicine.', 'error');
      return false;
    }

    const prescriptionData: PrescriptionData = {
      patientName: patientName.trim(),
      age: age.trim(),
      gender,
      bloodGroup,
      doctorName: doctorName.trim(),
      date,
      disease: disease.trim(),
      notes,
      caseNumber: caseNumber.trim(),
      medicines: prescriptionMedicines.map((pm) => ({
        id: getMedKey(pm.medicine),
        name: pm.medicine.name,
        quantity: pm.quantity,
      })),
      createdAt: new Date(),
    };

    try {
      const res = await fetch('/api/prescriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(prescriptionData),
      });
      if (!res.ok) {
        showToast('Failed to save prescription', 'error');
        return false;
      }
      const saved = await res.json();
      if (saved.caseNumber) setCaseNumber(saved.caseNumber);
      showToast('Prescription saved!', 'success');
      return true;
    } catch {
      showToast('Failed to save prescription', 'error');
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await savePrescription();
    if (ok) setSubmitted(true);
  };

  const downloadPrescription = async () => {
    const saved = await savePrescription();
    if (!saved) return;

    const content = [
      'Prescription',
      `Case Number: ${caseNumber}`,
      `Patient Name: ${patientName}`,
      `Disease: ${disease || '-'}`,
      'Medicines:',
      ...prescriptionMedicines.map((pm) => `- ${pm.medicine.name} x${pm.quantity}`),
      `Notes: ${notes || '-'}`,
    ].join('\n');

    const file = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(file);
    const element = document.createElement('a');
    element.href = url;
    element.download = `prescription_${caseNumber || 'rx'}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    URL.revokeObjectURL(url);
  };

  const printPrescription = async () => {
    const saved = await savePrescription();
    if (!saved) return;

    const noteItems = notes
      ? notes
          .split('\n')
          .filter((line) => line.trim() !== '')
          .map((line) => `<li>${escapeHtml(line)}</li>`)
          .join('')
      : '<li>-</li>';

    const medicineRows = prescriptionMedicines
      .map(
        (pm) => `
          <tr>
            <td>${escapeHtml(pm.medicine.name)}</td>
            <td>${pm.quantity}</td>
            <td>${escapeHtml(pm.medicine.manufacturer_name || '-')}</td>
            <td>${escapeHtml(pm.medicine.pack_size_label || '-')}</td>
          </tr>
        `
      )
      .join('');

    const printContent = `
      <html><head><title>Prescription</title>
      <style>
        body { font-family: 'Montserrat', Arial, sans-serif; font-size: 22px; color: #22223b; padding: 32px; }
        h1 { font-size: 2em; color: rgb(18, 29, 53); margin-bottom: 0.5em; }
        ul { padding-left: 1.5em; }
        li { font-size: 1.15em; margin-bottom: 0.5em; }
        .section-label { font-weight: bold; color: #22223b; }
        .details-table { width: 100%; border-collapse: collapse; margin-bottom: 1.5em; }
        .details-table td { padding: 6px 12px; font-size: 1.1em; }
        .details-table tr:nth-child(even) { background: #f3f6fa; }
        .med-table { width: 100%; border-collapse: collapse; margin-bottom: 1.5em; }
        .med-table th, .med-table td { border: 1px solid #cbd5e1; padding: 8px 12px; font-size: 1.1em; }
        .med-table th { background: #e0e7ff; color: #22223b; font-weight: bold; }
        @media print {
          @page { margin: 0; }
          body { margin: 0; box-shadow: none; }
        }
      </style>
      </head><body>
      <h1>Prescription</h1>
      <table class="details-table">
        <tr><td class="section-label">Case Number:</td><td>${escapeHtml(caseNumber)}</td></tr>
        <tr><td class="section-label">Patient Name:</td><td>${escapeHtml(patientName)}</td></tr>
        <tr><td class="section-label">Disease:</td><td>${escapeHtml(disease || '-')}</td></tr>
        <tr><td class="section-label">Age:</td><td>${escapeHtml(age)}</td></tr>
        <tr><td class="section-label">Gender:</td><td>${escapeHtml(gender)}</td></tr>
        <tr><td class="section-label">Doctor Name:</td><td>${escapeHtml(doctorName)}</td></tr>
        <tr><td class="section-label">Date:</td><td>${escapeHtml(date)}</td></tr>
      </table>
      <div class="section-label" style="margin-bottom: 0.5em;">Medicines:</div>
      <table class="med-table">
        <thead>
          <tr><th>Name</th><th>Quantity</th><th>Manufacturer</th><th>Pack Size</th></tr>
        </thead>
        <tbody>${medicineRows}</tbody>
      </table>
      <div class="section-label" style="margin-bottom: 0.5em;">Notes:</div>
      <ul style="font-size: 1.15em; margin-bottom: 2em;">${noteItems}</ul>
      </body></html>
    `;

    const newWindow = window.open('', '', 'width=800,height=800');
    if (newWindow) {
      newWindow.document.open();
      newWindow.document.write(printContent);
      newWindow.document.close();
      newWindow.focus();
      newWindow.onafterprint = () => newWindow.close();
      setTimeout(() => newWindow.print(), 200);
    }
  };

  const addCustomMedicine = () => {
    const trimmed = customMedicineName.trim();
    if (!trimmed) {
      showToast('Please enter a medicine name.', 'error');
      return;
    }
    const qty = Number.isFinite(customMedicineQuantity) && customMedicineQuantity > 0 ? customMedicineQuantity : 1;
    const newMedicine: Medicine = { id: trimmed, name: trimmed };
    setPrescriptionMedicines((prev) => {
      const idx = prev.findIndex((pm) => getMedKey(pm.medicine) === trimmed);
      if (idx !== -1) {
        return prev.map((pm, i) => (i === idx ? { ...pm, quantity: pm.quantity + qty } : pm));
      }
      return [...prev, { medicine: newMedicine, quantity: qty }];
    });
    setCustomMedicineName('');
    setCustomMedicineQuantity(1);
  };

  const resetForm = () => {
    setSubmitted(false);
    setPatientName('');
    setAge('');
    setGender('');
    setBloodGroup('');
    setDisease('');
    setNotes('');
    setCaseNumber('');
    setIsExistingPatient(false);
    setSearchTerm('');
    setSearchResults([]);
    setPrescriptionMedicines([]);
    setCustomMedicineName('');
    setCustomMedicineQuantity(1);
  };

  return (
    <PortalShell
      roleLabel="Doctor Portal"
      userName={doctorName}
      navItems={doctorNavItems}
      accentGradient="from-indigo-500 via-violet-500 to-cyan-500"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-indigo-500" />
              HealthSync Rx Studio
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Create, preview, download, and print verified prescriptions
            </p>
          </div>
          {caseNumber && (
            <span className="px-4 py-1.5 rounded-full text-xs font-bold font-mono bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow">
              {isExistingPatient ? `Existing Patient · ${caseNumber}` : `New Case · ${caseNumber}`}
            </span>
          )}
        </div>

        {submitted ? (
          <div className="glass-card rounded-3xl p-8 max-w-2xl mx-auto text-center space-y-5 animate-fade-in-up">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Prescription Submitted</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Case <strong>{caseNumber}</strong> for <strong>{patientName}</strong> has been saved.
            </p>
            <div className="text-left rounded-2xl p-4 bg-slate-100/80 dark:bg-slate-800/60 space-y-2 text-sm">
              <p><strong>Medicines:</strong></p>
              <ul className="list-disc pl-5 space-y-1">
                {prescriptionMedicines.map((pm, idx) => (
                  <li key={`${getMedKey(pm.medicine)}-${idx}`}>
                    {pm.medicine.name} × {pm.quantity}
                  </li>
                ))}
              </ul>
              <p><strong>Notes:</strong> {notes || '-'}</p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="px-6 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-500 to-cyan-500 shadow-lg cursor-pointer"
            >
              Create New Prescription
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Builder Form */}
            <form onSubmit={handleSubmit} className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Case Number *
                  </label>
                  <input
                    type="text"
                    value={caseNumber}
                    onChange={(e) => { if (!isExistingPatient) setCaseNumber(e.target.value); }}
                    required
                    readOnly={isExistingPatient}
                    placeholder={loading ? 'Checking...' : 'CASE0001'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 font-mono text-sm ${
                      isExistingPatient
                        ? 'bg-slate-100 dark:bg-slate-800/40 cursor-not-allowed'
                        : 'bg-white/80 dark:bg-slate-800/80'
                    }`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Patient Name *
                  </label>
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    required
                    placeholder="Start typing patient name..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Age *</label>
                  <input
                    type="number"
                    min="0"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Gender *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Blood Group *</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                  >
                    {bloodGroups.map((bg) => (
                      <option key={bg || 'empty'} value={bg}>{bg || 'Select'}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Diagnosis / Disease</label>
                  <input
                    type="text"
                    value={disease}
                    onChange={(e) => setDisease(e.target.value)}
                    placeholder="e.g. Viral Fever"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Date *</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Doctor Name *</label>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                />
              </div>

              {/* Medicine Search */}
              <div className="relative">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Search Medicine Database
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search e.g. Augmentin, Azithral..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                {searchResults.length > 0 && (
                  <ul className="absolute z-30 mt-1.5 w-full max-h-56 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl divide-y divide-slate-100 dark:divide-slate-800">
                    {searchResults.map((med, idx) => (
                      <li
                        key={`${getMedKey(med)}-${idx}`}
                        onClick={() => handleMedicineSelect(med)}
                        className="px-4 py-2.5 cursor-pointer hover:bg-indigo-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{med.name}</div>
                          {med.manufacturer_name && (
                            <div className="text-xs text-slate-500">{med.manufacturer_name}</div>
                          )}
                        </div>
                        {med.pack_size_label && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 shrink-0">
                            {med.pack_size_label}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Selected Medicines */}
              {prescriptionMedicines.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Prescribed Medicines ({prescriptionMedicines.length})
                  </h3>
                  {prescriptionMedicines.map((pm, idx) => {
                    const medKey = getMedKey(pm.medicine);
                    return (
                      <div
                        key={`${medKey}-${idx}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/70"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Pill className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span className="font-semibold text-sm truncate">{pm.medicine.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => removeMedicine(medKey)}
                            className="p-1.5 rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-sm font-bold">{pm.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleMedicineSelect(pm.medicine)}
                            className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrescriptionMedicines((prev) => prev.filter((m) => getMedKey(m.medicine) !== medKey))}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer ml-1"
                            aria-label="Remove medicine"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Custom Medicine */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Add Custom Medicine
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={customMedicineName}
                    onChange={(e) => setCustomMedicineName(e.target.value)}
                    placeholder="Custom medicine name"
                    className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                  />
                  <input
                    type="number"
                    min="1"
                    value={customMedicineQuantity}
                    onChange={(e) => setCustomMedicineQuantity(Number(e.target.value))}
                    className="w-24 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                  />
                  <button
                    type="button"
                    onClick={addCustomMedicine}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Clinical Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Dosage timing, rest advice, follow-up date..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <button
                  type="submit"
                  className="py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 shadow-lg cursor-pointer hover:scale-[1.01] transition-transform"
                >
                  Submit Rx
                </button>
                <button
                  type="button"
                  onClick={downloadPrescription}
                  className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl font-semibold text-white bg-emerald-500 hover:bg-emerald-600 cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download
                </button>
                <button
                  type="button"
                  onClick={printPrescription}
                  className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl font-semibold text-white bg-amber-500 hover:bg-amber-600 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Print
                </button>
              </div>
            </form>

            {/* Live Rx Preview */}
            <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-4 sticky top-24">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Live Rx Preview
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Dr. {doctorName || 'Doctor'}
                  </h2>
                </div>
                <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {caseNumber || 'CASE----'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm">
                <p><strong>Patient:</strong> {patientName || '-'}</p>
                <p><strong>Date:</strong> {date || '-'}</p>
                <p><strong>Age / Gender:</strong> {age || '-'} / {gender || '-'}</p>
                <p><strong>Blood:</strong> {bloodGroup || '-'}</p>
              </div>

              <div className="rounded-xl p-3 bg-indigo-50/70 dark:bg-indigo-950/40 text-sm">
                <strong>Diagnosis:</strong> {disease || 'Not specified'}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Rx Medications
                </h3>
                {prescriptionMedicines.length === 0 ? (
                  <p className="text-xs text-slate-400">No medicines added yet.</p>
                ) : (
                  <ul className="space-y-1.5 text-sm">
                    {prescriptionMedicines.map((pm, idx) => (
                      <li key={`preview-${getMedKey(pm.medicine)}-${idx}`} className="flex justify-between">
                        <span>{pm.medicine.name}</span>
                        <span className="font-semibold">× {pm.quantity}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {notes && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-3 text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                  <strong>Notes:</strong> {notes}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
}