import {
  LayoutDashboard,
  Bot,
  FileCheck2,
  ClipboardCheck,
  Repeat2,
  Timer,
  CalendarDays,
  BookOpen,
  BarChart3,
  Award,
  Settings,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { PLATFORM_CONFIG } from '../../config/creator';
import type { ViewId } from '../../types/achievers';

export interface NavItem {
  id: ViewId;
  label: string;
  icon: typeof LayoutDashboard;
  group: 'Core' | 'Practice' | 'Productivity' | 'System';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Core' },
  { id: 'tutor', label: 'AI Tutor', icon: Bot, group: 'Core' },
  { id: 'evaluator', label: 'Answer Evaluator', icon: FileCheck2, group: 'Core' },
  { id: 'exams', label: 'Exam Centre', icon: ClipboardCheck, group: 'Practice' },
  { id: 'revision', label: 'Revision Engine', icon: Repeat2, group: 'Practice' },
  { id: 'focus', label: 'Focus Room', icon: Timer, group: 'Productivity' },
  { id: 'planner', label: 'Study Planner', icon: CalendarDays, group: 'Productivity' },
  { id: 'library', label: 'Study Library', icon: BookOpen, group: 'Productivity' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'System' },
  { id: 'achievements', label: 'Achievements', icon: Award, group: 'System' },
  { id: 'profile', label: 'Profile & Settings', icon: Settings, group: 'System' },
  { id: 'about', label: 'About ACHIEVERS', icon: Info, group: 'System' },
];

const GROUP_ORDER: NavItem['group'][] = ['Core', 'Practice', 'Productivity', 'System'];

interface SidebarProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  timerRunning: boolean;
  timerLabel: string;
}

export function Sidebar({
  activeView,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  timerRunning,
  timerLabel,
}: SidebarProps) {
  const renderNavContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-white dark:bg-[#070D1B] border-r border-slate-200 dark:border-slate-800/80">
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800/80">
        {(!collapsed || isMobile) ? (
          <button
            type="button"
            onClick={() => {
              onNavigate('dashboard');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="32" height="32" rx="8" fill="#1D4ED8" />
              <path
                d="M16 7L24 23H20.2L18.4 19.2H13.6L11.8 23H8L16 7ZM17.1 16.2L16 13.7L14.9 16.2H17.1Z"
                fill="white"
              />
            </svg>
            <span className="font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              {PLATFORM_CONFIG.productName}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            aria-label="ACHIEVERS Dashboard"
            className="mx-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
          >
            <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#1D4ED8" />
              <path
                d="M16 7L24 23H20.2L18.4 19.2H13.6L11.8 23H8L16 7ZM17.1 16.2L16 13.7L14.9 16.2H17.1Z"
                fill="white"
              />
            </svg>
          </button>
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {!isMobile && collapsed && (
        <div className="flex justify-center py-2 border-b border-slate-200 dark:border-slate-800/80">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
        {GROUP_ORDER.map((group) => {
          const items = NAV_ITEMS.filter((i) => i.group === group);
          return (
            <div key={group}>
              {(!collapsed || isMobile) && (
                <p className="px-3 mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-500">
                  {group}
                </p>
              )}
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
                          onCloseMobile();
                        }}
                        title={collapsed && !isMobile ? item.label : undefined}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                        } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {(!collapsed || isMobile) && (
                          <span className="truncate">{item.label}</span>
                        )}
                        {item.id === 'focus' && timerRunning && (!collapsed || isMobile) && (
                          <span
                            className={`ml-auto font-mono text-[11px] tabular-nums ${
                              active ? 'text-blue-100' : 'text-cyan-600 dark:text-cyan-400'
                            }`}
                          >
                            {timerLabel}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {(!collapsed || isMobile) && (
        <div className="border-t border-slate-200 dark:border-slate-800/80 px-4 py-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-500">
          {PLATFORM_CONFIG.footerCredit}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[82vw]">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
