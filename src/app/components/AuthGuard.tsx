'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface AuthGuardProps {
  allowedRoles?: string[];
  children: React.ReactNode;
}

export default function AuthGuard({ allowedRoles, children }: AuthGuardProps) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      const email = localStorage.getItem('userEmail');
      if (!email) {
        router.replace('/auth/signin');
        return;
      }

      try {
        const res = await fetch(`/api/user?email=${encodeURIComponent(email)}`, {
          credentials: 'include',
        });

        if (!res.ok) {
          localStorage.removeItem('userEmail');
          localStorage.removeItem('userName');
          localStorage.removeItem('userRole');
          router.replace('/auth/signin');
          return;
        }

        const user = await res.json();
        if (allowedRoles && !allowedRoles.includes(user.role)) {
          router.replace('/auth/signin');
          return;
        }

        localStorage.setItem('userRole', user.role);
        if (user.name) localStorage.setItem('userName', user.name);

        if (active) setAuthorized(true);
      } catch {
        router.replace('/auth/signin');
      }
    };

    verifySession();
    return () => {
      active = false;
    };
  }, [allowedRoles, router]);

  if (!authorized) {
    return (
      <div style={{ padding: '32px', textAlign: 'center' }}>
        Verifying session...
      </div>
    );
  }

  return <>{children}</>;
}