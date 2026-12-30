import { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  Bell,
  Sun,
  Moon,
  HelpCircle,
  User,
  Check,
  Settings,
} from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import type { ViewId, UserProfile } from '../../types/achievers';

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  targetView: ViewId;
}

interface TopBarProps {
  activeView: ViewId;
  theme: 'dark' | 'light';
  profile: UserProfile;
  notifications: NotificationItem[];
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
  onOpenGuide: () => void;
  onNavigate: (view: ViewId) => void;
  onDismissNotification: (id: string) => void;
}

export function TopBar({
  activeView,
  theme,
  profile,
  notifications,
  onToggleTheme,
  onOpenMobileMenu,
  onOpenSearch,
  onOpenGuide,
  onNavigate,
  onDismissNotification,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const currentTitle = NAV_ITEMS.find((i) => i.id === activeView)?.label ?? 'Dashboard';

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-[#050914]/85 glass-panel px-4 sm:px-6 lg:px-8">
      {/* Left: mobile trigger + contextual heading */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white truncate">
          {currentTitle}
        </h1>
      </div>

      {/* Right: compact working utility controls */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1221] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-blue-500/50 transition-colors whitespace-nowrap shrink-0"
          aria-label="Open global search"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden md:inline font-mono text-[10px] text-slate-400">⌘K</kbd>
        </button>

        <button
          type="button"
          onClick={onOpenGuide}
          title="Quick Start Guide"
          aria-label="Open quick start guide"
          className="hidden sm:inline-flex rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell className="h-4 w-4" />
            {notifications.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white tabular-nums">
                {notifications.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] shadow-xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Notifications
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {notifications.length} active
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    All caught up. No pending reminders.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-start justify-between gap-2 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(n.targetView);
                          setNotifOpen(false);
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {n.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {n.detail}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissNotification(n.id)}
                        aria-label="Dismiss reminder"
                        title="Dismiss"
                        className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            aria-label="Open profile menu"
            className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1221] px-2 py-1 text-sm hover:border-blue-500/50 transition-colors"
          >
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="h-6 w-6 rounded-md object-cover"
              />
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600/15 text-blue-600 dark:text-blue-400">
                <User className="h-3.5 w-3.5" />
              </span>
            )}
            <span className="hidden md:inline max-w-[110px] truncate text-xs font-medium text-slate-800 dark:text-slate-200">
              {profile.name}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] shadow-xl py-1.5">
              <div className="border-b border-slate-100 dark:border-slate-800 px-3.5 py-2.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {profile.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {profile.email || profile.educationLevel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onNavigate('profile');
                  setProfileOpen(false);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Settings className="h-3.5 w-3.5" />
                Profile & Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('about');
                  setProfileOpen(false);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                About ACHIEVERS
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
