'use client';

import React from 'react';
import AuthGuard from '../components/AuthGuard';

export default function DoctorPortalLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard allowedRoles={['doctor']}>{children}</AuthGuard>;
}