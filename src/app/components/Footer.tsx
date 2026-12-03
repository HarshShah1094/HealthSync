import React from 'react';
import Link from 'next/link';

const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/90 backdrop-blur-md text-slate-600 dark:text-slate-400 py-5 px-6 text-sm">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="font-medium">© {new Date().getFullYear()} HealthSync. All rights reserved.</p>
        <div className="flex items-center gap-6">
          <Link href="/privacy" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;