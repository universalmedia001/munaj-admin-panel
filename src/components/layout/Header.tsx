import React, { useState } from 'react';
import {
  Menu,
  Sun,
  Moon,
  Bell,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import type { NavSection } from './Sidebar';
import type { NotificationItem } from '../../types/database';

interface HeaderProps {
  currentSection: NavSection;
  onOpenMobileSidebar: () => void;
  onNavigate: (section: NavSection) => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  supabaseConnected: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentSection,
  onOpenMobileSidebar,
  onNavigate,
  notifications,
  onMarkNotificationRead,
  soundEnabled,
  onToggleSound,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { profile } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);

  const getSectionTitle = () => {
    switch (currentSection) {
      case 'dashboard':
        return 'Dashboard Overview';
      case 'food-items':
        return 'Food Catalog & Dishes';
      case 'categories':
        return 'Menu Categories';
      case 'orders':
        return 'Order Processing & Dispatch';
      case 'customers':
        return 'Customer Directory';
      case 'support':
        return 'Customer Support Desk';
      case 'announcements':
        return 'Marketing Announcements';
      case 'promotions':
        return 'Promotions & Discounts';
      case 'testimonials':
        return 'Customer Reviews & Feedback';
      case 'media':
        return 'Media & Photo Library';
      case 'notifications':
        return 'Customer Broadcasts & Alerts';
      case 'website-settings':
        return 'Storefront & Website Settings';
      case 'admin-profile':
        return 'Administrator Account Profile';
      case 'settings':
        return 'System & Operational Settings';
      default:
        return 'Admin Panel';
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-6 flex items-center justify-between transition-colors">
      {/* Left side: Mobile button & Page title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
              {getSectionTitle()}
            </h1>
          </div>
          <p className="text-[11px] text-zinc-400 hidden sm:block">
            MUNAJ Restaurant Food Ordering Network
          </p>
        </div>
      </div>

      {/* Right side: Audio sound alerts, theme toggle, notifications, profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Audio Sound alerts toggle */}
        <button
          onClick={onToggleSound}
          title={soundEnabled ? 'Order sound alerts enabled' : 'Order sound alerts muted'}
          className={`p-2 rounded-xl text-xs transition-colors border ${
            soundEnabled
              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 border-transparent hover:bg-zinc-200 dark:hover:bg-zinc-700'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Dark/Light mode toggle */}
        <button
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors relative"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-zinc-950 rounded-full text-[10px] font-bold flex items-center justify-center shadow-xs animate-bounce">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowNotifications(false)}
              />
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-zinc-900 dark:text-white">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] px-2 py-0.5 bg-amber-500/10 text-amber-500 font-bold rounded-full">
                        {unreadCount} unread
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      onNavigate('notifications');
                      setShowNotifications(false);
                    }}
                    className="text-[11px] text-amber-600 dark:text-amber-400 hover:underline font-medium"
                  >
                    View all
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/60">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-zinc-400">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          onMarkNotificationRead(n.id);
                          if (n.type === 'order') onNavigate('orders');
                          if (n.type === 'support') onNavigate('support');
                        }}
                        className={`p-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition-colors ${
                          !n.read ? 'bg-amber-500/5' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                            {n.title}
                          </p>
                          <span className="text-[10px] text-zinc-400 whitespace-nowrap">
                            {new Date(n.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                          {n.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Profile Avatar / Link */}
        <button
          onClick={() => onNavigate('admin-profile')}
          className="flex items-center gap-2 p-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors pl-2"
          title="Account profile"
        >
          <img
            src={
              profile?.avatar_url ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
            }
            alt={profile?.full_name || 'Admin'}
            className="w-7 h-7 rounded-lg object-cover border border-amber-500/30"
          />
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 hidden xl:inline">
            {profile?.full_name?.split(' ')[0] || 'Admin'}
          </span>
        </button>
      </div>
    </header>
  );
};
