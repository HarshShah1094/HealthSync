'use client';

import React from 'react';
import AuthGuard from '../../components/AuthGuard';

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard allowedRoles={['admin']}>{children}</AuthGuard>;
}