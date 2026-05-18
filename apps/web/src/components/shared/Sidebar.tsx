import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  ClipboardList,
  Box,
  FolderKanban,
  CheckSquare,
  Users,
  LogOut,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import api from '@/lib/api';
import logoImg from '/logo-background.jpg';

interface NavBadges {
  reports: boolean; // true if staff hasn't submitted
  actions: number; // count of overdue
  plans: number; // count of pending
}

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Monthly Reports', href: '/reports', icon: FileText, badgeKey: 'reports' as const },
  { name: 'Site Logs', href: '/site-logs', icon: ClipboardList },
  { name: 'Block Production', href: '/production', icon: Box },
  { name: 'Resource Plans', href: '/resource-plans', icon: FolderKanban, badgeKey: 'plans' as const },
  { name: 'Action Items', href: '/actions', icon: CheckSquare, badgeKey: 'actions' as const },
];

const adminNavigation = [
  { name: 'Users', href: '/users', icon: Users },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const { user, logout, hasRole } = useAuthStore();
  const [badges, setBadges] = useState<NavBadges>({ reports: false, actions: 0, plans: 0 });

  // Fetch badge counts
  useEffect(() => {
    const fetchBadges = async () => {
      try {
        const response = await api.get('/dashboard');
        const data = response.data.data;

        // Check if current user (staff) has submitted report
        const isStaff = user?.role === 'STAFF';
        const hasNotSubmitted = isStaff && data.reports.missing.some(
          (m: { id: string }) => m.id === user?.id
        );

        setBadges({
          reports: hasNotSubmitted,
          actions: data.openActions.overdue || 0,
          plans: data.pendingPlans || 0,
        });
      } catch {
        // Silently fail - badges are not critical
      }
    };

    if (user) {
      fetchBadges();
    }
  }, [user]);

  const handleLogout = () => {
    logout();
  };

  const handleNavClick = () => {
    // Close sidebar on mobile when a link is clicked
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  const renderBadge = (badgeKey?: 'reports' | 'actions' | 'plans') => {
    if (!badgeKey) return null;

    if (badgeKey === 'reports' && badges.reports) {
      return (
        <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-danger text-[10px] font-medium text-white animate-pulse-soft">
          !
        </span>
      );
    }

    if (badgeKey === 'actions' && badges.actions > 0) {
      return (
        <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-warning/20 px-1.5 text-[10px] font-medium text-warning">
          {badges.actions}
        </span>
      );
    }

    if (badgeKey === 'plans' && badges.plans > 0 && hasRole(['ADMIN', 'MD'])) {
      return (
        <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-info/20 px-1.5 text-[10px] font-medium text-info">
          {badges.plans}
        </span>
      );
    }

    return null;
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 h-screen w-[260px] border-r border-border bg-background-surface transition-transform duration-300 lg:z-40 lg:w-[220px] lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <div className="flex items-center gap-3">
              <img
                src={logoImg}
                alt="Odernix"
                className="h-10 w-10 rounded-lg border border-border/60 bg-background-elevated object-contain p-1"
              />
              <div>
                <h1 className="font-semibold text-text-primary">Odernix OS</h1>
                <p className="text-xs text-text-muted">Operations System</p>
              </div>
            </div>
            {/* Mobile close button */}
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-text-muted hover:bg-background-elevated hover:text-text-primary lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={handleNavClick}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'border-accent/40 bg-accent/20 text-white shadow-[inset_0_0_0_1px_rgba(184,132,188,0.12)]'
                      : 'border-transparent text-text-secondary hover:border-accent/20 hover:bg-background-elevated hover:text-text-primary'
                  )}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" />
                  <span className="truncate">{item.name}</span>
                  {renderBadge(item.badgeKey)}
                </Link>
              );
            })}

            {/* Admin Navigation */}
            {hasRole(['ADMIN', 'MD']) && (
              <>
                <div className="my-4 border-t border-border" />
                {adminNavigation.map((item) => {
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      onClick={handleNavClick}
                      className={cn(
                        'flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all',
                        isActive
                          ? 'border-accent/40 bg-accent/20 text-white shadow-[inset_0_0_0_1px_rgba(184,132,188,0.12)]'
                          : 'border-transparent text-text-secondary hover:border-accent/20 hover:bg-background-elevated hover:text-text-primary'
                      )}
                    >
                      <item.icon className="h-5 w-5 flex-shrink-0" />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </>
            )}
          </nav>

          {/* User section */}
          <div className="border-t border-border p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-background-elevated">
                <span className="text-sm font-medium text-accent">
                  {user?.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium text-text-primary">
                  {user?.name}
                </p>
                <p className="truncate text-xs text-text-muted">
                  {user?.role}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="flex-shrink-0 rounded-lg p-2 text-text-muted hover:bg-background-elevated hover:text-danger transition-colors"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
