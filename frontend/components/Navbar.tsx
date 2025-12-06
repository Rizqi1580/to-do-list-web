'use client';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleLogout() {
    logout();
    router.push('/login');
  }

  const isActive = (path: string) => {
    if (!pathname) return false;
    if (path === '/') return pathname === '/';
    return pathname === path || pathname.startsWith(path + '/');
  };

  const linkClass = (path: string, base = 'rounded-md px-3 py-2 text-sm font-medium') =>
    `${base} ${isActive(path) ? 'bg-gray-900 text-white' : 'text-gray-300 hover:bg-white/5 hover:text-white'}`;

  const mobileLinkClass = (path: string) =>
    `${isActive(path) ? 'block rounded-md px-3 py-2 text-base font-medium text-white bg-gray-900' : 'block rounded-md px-3 py-2 text-base font-medium text-gray-300 hover:bg-white/5 hover:text-white'}`;

  return (
    <nav className="bg-gray-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <div className="shrink-0">
              <Link href="/dashboard" className="text-white font-bold text-lg">TODO</Link>
            </div>
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-4">
                <Link href="/dashboard" className={linkClass('/dashboard')}>Dashboard</Link>
                <Link href="/tasks" className={linkClass('/tasks')}>Tasks</Link>
                <Link href="/find" className={linkClass('/find')}>Find Users</Link>
                <Link href="/profile" className={linkClass('/profile')}>Profile</Link>
              </div>
            </div>
          </div>

          <div className="hidden md:block">
            <div className="ml-4 flex items-center md:ml-6">
              <div className="text-sm text-gray-400 mr-6">{user?.email}</div>
              <button
                onClick={handleLogout}
                type="button"
                className="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-white/5 hover:text-white"
              >
                Logout
              </button>
            </div>
          </div>

          <div className="flex md:hidden">
            <button
              onClick={() => setMobileOpen((v) => !v)}
              type="button"
              className="relative inline-flex items-center justify-center rounded-md p-2 text-gray-400 hover:bg-white/5 hover:text-white"
            >
              <span className="sr-only">Open main menu</span>
              {!mobileOpen ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
                  <path d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
                  <path d="M6 18 18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="block md:hidden">
          <div className="space-y-1 px-2 pt-2 pb-3 sm:px-3">
            <Link href="/dashboard" className={mobileLinkClass('/dashboard')}>Dashboard</Link>
            <Link href="/tasks" className={mobileLinkClass('/tasks')}>Tasks</Link>
            <Link href="/find" className={mobileLinkClass('/find')}>Find Users</Link>
            <Link href="/profile" className={mobileLinkClass('/profile')}>Profile</Link>
          </div>
          <div className="border-t border-white/10 pt-4 pb-3">
            <div className="px-5">
              <div className="text-base font-medium text-white">{user?.email}</div>
            </div>
            <div className="mt-3 space-y-1 px-2">
              <button
                onClick={handleLogout}
                className="block w-full text-left rounded-md px-3 py-2 text-base font-medium text-gray-400 hover:bg-white/5 hover:text-white"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}