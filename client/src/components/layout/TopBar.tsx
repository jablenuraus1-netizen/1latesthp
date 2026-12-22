import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  CalendarPlus,
  Moon,
  Search,
  Siren,
  Sun,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { useUiStore } from '../../store/ui.store';
import { Avatar } from '../ui/Avatar';
import { UniversalSearchModal } from './UniversalSearch';

export function TopBar() {
  const user = useAuthStore((s) => s.user);
  const {
    darkMode,
    toggleDarkMode,
    universalSearchOpen,
    universalSearchSeed,
    openUniversalSearch,
    closeUniversalSearch,
  } = useUiStore();
  const navigate = useNavigate();

  const [now, setNow] = useState(() => new Date());
  const desktopSearchTriggerRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchTriggerRef = useRef<HTMLButtonElement | null>(null);

  // Update date pill every minute
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (universalSearchOpen) {
          closeUniversalSearch();
        } else {
          openUniversalSearch('');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [universalSearchOpen, openUniversalSearch, closeUniversalSearch]);

  const { data: healthOk } = useQuery({
    queryKey: ['health-pill'],
    queryFn: async () => {
      try {
        const res = await fetch('/api/health');
        return res.ok;
      } catch {
        return false;
      }
    },
    refetchInterval: 60_000,
    initialData: true,
  });

  const { data: notifData } = useQuery<any>({
    queryKey: ['system-notifications'],
    queryFn: () => apiFetch('/system/notifications'),
    staleTime: 30_000,
  });

  const unreadCount: number = useMemo(() => {
    if (typeof notifData?.summary?.unreadCount === 'number') return notifData.summary.unreadCount;
    const list: any[] = notifData?.notifications ?? [];
    return list.filter((n) => !n.isRead && !n.readAt).length;
  }, [notifData]);

  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);

  return (
    <>
      <header className="shrink-0 z-30 flex flex-col gap-2 px-4 md:px-6 pt-3 pb-2">
        {/* Main Row */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Live Date Pill + Always-visible wide Universal Search Bar (Desktop/Tablet) */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className="hidden xl:inline-flex items-center gap-2 rounded-full bg-[#FFFFFF] dark:bg-[#1D2334] border border-[#232A3F]/10 dark:border-[#EEF0F6]/10 px-3.5 py-2 text-xs font-medium text-[#232A3F] dark:text-[#EEF0F6] whitespace-nowrap shrink-0 min-h-[42px]"
              title={healthOk ? 'Hospital systems live' : 'Reconnecting'}
            >
              <span
                className={`h-2 w-2 rounded-full ${healthOk ? 'bg-emerald-500' : 'bg-amber-500'}`}
                aria-hidden="true"
              />
              <span className="tabular-nums">{formattedDate}</span>
            </div>

            {/* Wide Pill-Shaped Universal Search Input (Desktop & Tablet) */}
            <div className="hidden md:flex items-center gap-2.5 w-full min-w-[280px] max-w-[440px] rounded-full bg-[#FFFFFF] dark:bg-[#1D2334] border border-[#232A3F]/15 dark:border-[#EEF0F6]/15 hover:border-[#7FD1C3] focus-within:border-[#7FD1C3] focus-within:ring-2 focus-within:ring-[#7FD1C3]/35 px-4 min-h-[44px] shadow-[0_2px_10px_rgba(35,42,63,0.04)] transition-all">
              <Search className="h-5 w-5 shrink-0 text-[#232A3F]/55 dark:text-[#EEF0F6]/55" />
              <input
                ref={desktopSearchTriggerRef}
                type="text"
                readOnly={false}
                value=""
                onClick={() => openUniversalSearch('')}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) openUniversalSearch(val);
                }}
                placeholder="Search patients, doctors, modules, IDs…"
                aria-label="Universal search"
                className="flex-1 min-w-0 bg-transparent text-sm text-[#232A3F] dark:text-[#EEF0F6] placeholder:text-[#232A3F]/55 dark:placeholder:text-[#EEF0F6]/50 outline-none cursor-text"
              />
              <kbd className="inline-flex items-center rounded-full bg-[#F6F3EC] dark:bg-[#141824] border border-[#232A3F]/10 dark:border-[#EEF0F6]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#232A3F]/75 dark:text-[#EEF0F6]/75 whitespace-nowrap shrink-0">
                {isMac ? '⌘K' : 'Ctrl+K'}
              </kbd>
            </div>

            {/* Mobile compact brand/date indicator */}
            <div className="flex md:hidden items-center gap-2 min-w-0">
              <span
                className={`h-2.5 w-2.5 rounded-full shrink-0 ${healthOk ? 'bg-emerald-500' : 'bg-amber-500'}`}
                aria-hidden="true"
              />
              <span className="text-sm font-bold tracking-tight text-[#232A3F] dark:text-[#EEF0F6] truncate">
                Evercare
              </span>
            </div>
          </div>

          {/* Right Actions: Theme, Emergency, Notifications, New Appointment, Avatar */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              title={darkMode ? 'Light theme' : 'Dark theme'}
              className="h-11 w-11 rounded-full bg-[#FFFFFF] dark:bg-[#1D2334] border border-[#232A3F]/10 dark:border-[#EEF0F6]/10 flex items-center justify-center text-[#232A3F] dark:text-[#EEF0F6] hover:bg-[#7FD1C3] hover:text-[#232A3F] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7FD1C3]"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => navigate('/emergency')}
              className="inline-flex items-center gap-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <Siren className="h-5 w-5 shrink-0" />
              <span className="hidden sm:inline">Emergency</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/notifications')}
              aria-label={`Notifications (${unreadCount} unread)`}
              title="Notifications"
              className="relative h-11 w-11 rounded-full bg-[#FFFFFF] dark:bg-[#1D2334] border border-[#232A3F]/10 dark:border-[#EEF0F6]/10 flex items-center justify-center text-[#232A3F] dark:text-[#EEF0F6] hover:bg-[#7FD1C3] hover:text-[#232A3F] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7FD1C3]"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/appointments?new=1')}
              className="inline-flex items-center gap-2 rounded-full bg-[#7FD1C3] hover:bg-[#6BC4B5] text-[#232A3F] px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px] shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#232A3F]"
            >
              <CalendarPlus className="h-5 w-5 shrink-0" />
              <span className="hidden lg:inline">New Appointment</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/profile')}
              aria-label="Open profile"
              title={`${user?.firstName ?? 'Super'} ${user?.lastName ?? 'User'}`}
              className="rounded-full p-0.5 hover:ring-2 hover:ring-[#7FD1C3] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7FD1C3] shrink-0"
            >
              <Avatar
                src={user?.avatarUrl}
                name={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() || 'Super User'}
                size="md"
              />
            </button>
          </div>
        </div>

        {/* Mobile Full-Width Search Trigger (<768px) */}
        <button
          ref={mobileSearchTriggerRef}
          type="button"
          onClick={() => openUniversalSearch('')}
          className="md:hidden w-full min-h-[44px] flex items-center justify-between gap-2 rounded-full bg-[#FFFFFF] dark:bg-[#1D2334] border border-[#232A3F]/15 dark:border-[#EEF0F6]/15 px-4 text-left text-sm text-[#232A3F]/60 dark:text-[#EEF0F6]/55 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7FD1C3]"
        >
          <span className="inline-flex items-center gap-2.5 min-w-0 truncate">
            <Search className="h-5 w-5 shrink-0 text-[#232A3F]/55 dark:text-[#EEF0F6]/55" />
            <span className="truncate">Search patients, doctors, modules, IDs…</span>
          </span>
        </button>
      </header>

      <UniversalSearchModal
        open={universalSearchOpen}
        initialQuery={universalSearchSeed}
        onClose={closeUniversalSearch}
        restoreFocusRef={desktopSearchTriggerRef}
      />
    </>
  );
}
