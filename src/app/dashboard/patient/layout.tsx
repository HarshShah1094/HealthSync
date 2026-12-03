'use client';

import React from 'react';
import AuthGuard from '../../components/AuthGuard';

export default function PatientDashboardLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard allowedRoles={['patient']}>{children}</AuthGuard>;
}