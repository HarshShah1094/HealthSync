'use client';

import React from 'react';

export function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in-up">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="glass-card rounded-2xl p-5 space-y-3">
            <div className="h-4 w-24 rounded-lg skeleton-shimmer" />
            <div className="h-8 w-16 rounded-lg skeleton-shimmer" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0, 1].map((i) => (
          <div key={i} className="glass-card rounded-2xl p-6 space-y-4">
            <div className="h-5 w-44 rounded-lg skeleton-shimmer" />
            <div className="h-44 w-full rounded-xl skeleton-shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}