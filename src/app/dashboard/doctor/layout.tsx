'use client';

import React from 'react';
import AuthGuard from '../../components/AuthGuard';

export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={['doctor']}>
      <div className="w-full">{children}</div>
    </AuthGuard>
  );
}