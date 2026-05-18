import { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Bell, Moon, Sun, Menu, FileText, CheckSquare, FolderKanban, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTheme } from '@/hooks/use-theme';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth';

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/reports': 'Weekly Reports',
  '/site-logs': 'Site Logs',
  '/production': 'Block Production',
  '/resource-plans': 'Resource Plans',
  '/actions': 'Action Items',
  '/users': 'User Management',
};

interface NotificationData {
  missingReports: number;
  overdueActions: number;
  pendingPlans: number;
}

interface TopbarProps {
  onMenuClick: () => void;
}

export function Topbar({ onMenuClick }: TopbarProps) {
  const location = useLocation();
  const [currentTime, setCurrentTime] = useState(new Date());
  const { theme, toggleTheme } = useTheme();
  const { hasRole } = useAuthStore();
  const [notifications, setNotifications] = useState<NotificationData>({
    missingReports: 0,
    overdueActions: 0,
    pendingPlans: 0,
  });
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const isManagement = hasRole(['ADMIN', 'MD']);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch notification counts
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await api.get('/dashboard');
        const data = response.data.data;
        setNotifications({
          missingReports: data.reports?.missing?.length || 0,
          overdueActions: data.openActions?.overdue || 0,
          pendingPlans: data.pendingPlans || 0,
        });
      } catch (error) {
        console.error('Failed to fetch notifications:', error);
      }
    };

    fetchNotifications();
    // Refresh notifications every 5 minutes
    const interval = setInterval(fetchNotifications, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const title = routeTitles[location.pathname] || 'Odernix OS';
  const totalNotifications = notifications.missingReports + notifications.overdueActions + notifications.pendingPlans;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background-surface/95 px-3 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-text-muted hover:bg-background-elevated hover:text-text-primary lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h2 className="text-base font-semibold text-text-primary sm:text-lg">{title}</h2>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {/* Live Time - hidden on small screens */}
        <div className="hidden items-center gap-2 text-sm sm:flex">
          <span className="text-text-muted">WAT</span>
          <span className="font-mono text-accent">
            {currentTime.toLocaleTimeString('en-NG', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false,
            })}
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark' } mode`}
          className="relative h-9 w-9"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        {/* Notifications */}
        {isManagement && (
          <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
            <PopoverTrigger asChild>
              <button className="relative rounded-lg p-2 text-text-muted hover:bg-background-elevated hover:text-text-primary transition-colors">
                <Bell className="h-5 w-5" />
                {totalNotifications > 0 && (
                  <Badge
                    variant="danger"
                    className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center p-0 text-[10px]"
                  >
                    {totalNotifications > 9 ? '9+' : totalNotifications}
                  </Badge>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
              <div className="border-b border-border px-4 py-3">
                <h3 className="font-semibold text-text-primary">Notifications</h3>
                <p className="text-xs text-text-muted">Items requiring attention</p>
              </div>
              <div className="divide-y divide-border">
                {notifications.missingReports > 0 && (
                  <Link
                    to="/reports?tab=missing"
                    onClick={() => setNotificationsOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-background-elevated transition-colors"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-warning/10">
                      <FileText className="h-4 w-4 text-warning" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-primary">
                        {notifications.missingReports} Missing Report{notifications.missingReports !== 1 ? 's' : ''}
                      </p>
                      <p className="text-xs text-text-muted">Staff haven't submitted this month</p>
                    </div>
                  </Link>
                )}
                {notifications.overdueActions > 0 && (
                  <Link
                    to="/actions?status=OVERDUE"
                    onClick={() => setNotificationsOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-background-elevated transition-colors"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-danger/10">
                      <Clock className="h-4 w-4 text-danger" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-primary">
                        {notifications.overdueActions} Overdue Action{notifications.overdueActions !== 1 ? 's' : ''}
                      </p>
                      <p className="text-xs text-text-muted">Action items past due date</p>
                    </div>
                  </Link>
                )}
                {notifications.pendingPlans > 0 && (
                  <Link
                    to="/resource-plans?status=PENDING"
                    onClick={() => setNotificationsOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-background-elevated transition-colors"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-info/10">
                      <FolderKanban className="h-4 w-4 text-info" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-primary">
                        {notifications.pendingPlans} Pending Plan{notifications.pendingPlans !== 1 ? 's' : ''}
                      </p>
                      <p className="text-xs text-text-muted">Resource plans awaiting approval</p>
                    </div>
                  </Link>
                )}
                {totalNotifications === 0 && (
                  <div className="px-4 py-8 text-center">
                    <CheckSquare className="h-8 w-8 mx-auto text-success mb-2" />
                    <p className="text-sm text-text-muted">All caught up!</p>
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </header>
  );
}
