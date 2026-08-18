import React, { useState } from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Layers,
  ShoppingBag,
  Users,
  LifeBuoy,
  Megaphone,
  Tag,
  Star,
  Image as ImageIcon,
  Bell,
  Settings,
  ChevronDown,
  ChevronRight,
  LogOut,
  X,
  Flame,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export type NavSection =
  | 'dashboard'
  | 'food-items'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'support'
  | 'announcements'
  | 'promotions'
  | 'testimonials'
  | 'media'
  | 'notifications'
  | 'payment-settings'
  | 'settings'
  | 'website-settings'
  | 'admin-profile';

interface SidebarProps {
  currentSection: NavSection;
  onNavigate: (section: NavSection, orderFilter?: string) => void;
  orderFilter?: string;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  pendingOrdersCount: number;
  openTicketsCount: number;
  unreadNotificationsCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentSection,
  onNavigate,
  orderFilter,
  isOpenMobile,
  onCloseMobile,
  pendingOrdersCount,
  openTicketsCount,
  unreadNotificationsCount,
}) => {
  const { profile, logout } = useAuth();
  const [menuExpanded, setMenuExpanded] = useState(true);
  const [ordersExpanded, setOrdersExpanded] = useState(true);
  const [contentExpanded, setContentExpanded] = useState(false);
  const [settingsExpanded, setSettingsExpanded] = useState(false);

  const isMenuSection = currentSection === 'food-items' || currentSection === 'categories';
  const isOrdersSection = currentSection === 'orders';
  const isContentSection =
    currentSection === 'announcements' ||
    currentSection === 'promotions' ||
    currentSection === 'testimonials';
  const isSettingsSection =
    currentSection === 'payment-settings' ||
    currentSection === 'settings' ||
    currentSection === 'website-settings' ||
    currentSection === 'admin-profile';

  const handleNav = (sec: NavSection, subFilter?: string) => {
    onNavigate(sec, subFilter);
    if (window.innerWidth < 1024) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-zinc-900 border-r border-zinc-800 text-zinc-300 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center text-zinc-950 font-black shadow-lg shadow-amber-500/20">
              <Flame className="w-5 h-5 text-zinc-950" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg tracking-wider text-white">MUNAJ</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-400 font-semibold uppercase tracking-wider">
                  Admin
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 font-medium">Food Operations & POS</p>
            </div>
          </div>

          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 custom-scrollbar text-xs font-medium">
          {/* Dashboard */}
          <button
            onClick={() => handleNav('dashboard')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
              currentSection === 'dashboard'
                ? 'bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20'
                : 'hover:bg-zinc-800/70 text-zinc-300 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </div>
          </button>

          {/* Menu Accordion */}
          <div>
            <button
              onClick={() => setMenuExpanded(!menuExpanded)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
                isMenuSection
                  ? 'text-amber-400 bg-amber-500/10'
                  : 'hover:bg-zinc-800/70 text-zinc-300 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <UtensilsCrossed className="w-4 h-4" />
                <span>Menu Catalog</span>
              </div>
              {menuExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>

            {menuExpanded && (
              <div className="pl-9 pr-2 py-1 space-y-1">
                <button
                  onClick={() => handleNav('food-items')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors flex items-center justify-between ${
                    currentSection === 'food-items'
                      ? 'text-amber-400 font-semibold bg-zinc-800'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  <span>Food Items</span>
                </button>
                <button
                  onClick={() => handleNav('categories')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors flex items-center justify-between ${
                    currentSection === 'categories'
                      ? 'text-amber-400 font-semibold bg-zinc-800'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  <span>Categories</span>
                </button>
              </div>
            )}
          </div>

          {/* Orders Accordion */}
          <div>
            <button
              onClick={() => setOrdersExpanded(!ordersExpanded)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
                isOrdersSection
                  ? 'text-amber-400 bg-amber-500/10'
                  : 'hover:bg-zinc-800/70 text-zinc-300 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-4 h-4" />
                <span>Orders</span>
              </div>
              <div className="flex items-center gap-2">
                {pendingOrdersCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-zinc-950 animate-pulse">
                    {pendingOrdersCount}
                  </span>
                )}
                {ordersExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </div>
            </button>

            {ordersExpanded && (
              <div className="pl-9 pr-2 py-1 space-y-0.5">
                {[
                  { label: 'All Orders', filter: 'all' },
                  { label: 'Pending', filter: 'Pending' },
                  { label: 'Confirmed', filter: 'Confirmed' },
                  { label: 'Preparing', filter: 'Preparing' },
                  { label: 'Ready', filter: 'Ready' },
                  { label: 'Out for Delivery', filter: 'Out for Delivery' },
                  { label: 'Delivered', filter: 'Delivered' },
                  { label: 'Cancelled', filter: 'Cancelled' },
                ].map((item) => (
                  <button
                    key={item.filter}
                    onClick={() => handleNav('orders', item.filter)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors flex items-center justify-between ${
                      isOrdersSection && (!orderFilter || orderFilter === item.filter)
                        ? 'text-amber-400 font-semibold bg-zinc-800'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.filter === 'Pending' && pendingOrdersCount > 0 && (
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Customers */}
          <button
            onClick={() => handleNav('customers')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
              currentSection === 'customers'
                ? 'bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20'
                : 'hover:bg-zinc-800/70 text-zinc-300 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <Users className="w-4 h-4" />
              <span>Customers</span>
            </div>
          </button>

          {/* Support */}
          <button
            onClick={() => handleNav('support')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
              currentSection === 'support'
                ? 'bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20'
                : 'hover:bg-zinc-800/70 text-zinc-300 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <LifeBuoy className="w-4 h-4" />
              <span>Live Support</span>
            </div>
            {openTicketsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30">
                {openTicketsCount}
              </span>
            )}
          </button>

          {/* Content Accordion */}
          <div>
            <button
              onClick={() => setContentExpanded(!contentExpanded)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
                isContentSection
                  ? 'text-amber-400 bg-amber-500/10'
                  : 'hover:bg-zinc-800/70 text-zinc-300 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Megaphone className="w-4 h-4" />
                <span>Marketing Content</span>
              </div>
              {contentExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>

            {contentExpanded && (
              <div className="pl-9 pr-2 py-1 space-y-1">
                <button
                  onClick={() => handleNav('announcements')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                    currentSection === 'announcements'
                      ? 'text-amber-400 font-semibold bg-zinc-800'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  Announcements
                </button>
                <button
                  onClick={() => handleNav('promotions')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                    currentSection === 'promotions'
                      ? 'text-amber-400 font-semibold bg-zinc-800'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  Promotions
                </button>
                <button
                  onClick={() => handleNav('testimonials')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                    currentSection === 'testimonials'
                      ? 'text-amber-400 font-semibold bg-zinc-800'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  Testimonials
                </button>
              </div>
            )}
          </div>

          {/* Media Library */}
          <button
            onClick={() => handleNav('media')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
              currentSection === 'media'
                ? 'bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20'
                : 'hover:bg-zinc-800/70 text-zinc-300 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <ImageIcon className="w-4 h-4" />
              <span>Media Library</span>
            </div>
          </button>

          {/* Notifications */}
          <button
            onClick={() => handleNav('notifications')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
              currentSection === 'notifications'
                ? 'bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20'
                : 'hover:bg-zinc-800/70 text-zinc-300 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4" />
              <span>Broadcast & Alerts</span>
            </div>
            {unreadNotificationsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/30 text-amber-300">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {/* Settings Accordion */}
          <div>
            <button
              onClick={() => setSettingsExpanded(!settingsExpanded)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
                isSettingsSection
                  ? 'text-amber-400 bg-amber-500/10'
                  : 'hover:bg-zinc-800/70 text-zinc-300 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </div>
              {settingsExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>

            {settingsExpanded && (
              <div className="pl-9 pr-2 py-1 space-y-1">
                <button
                  onClick={() => handleNav('payment-settings')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors flex items-center justify-between ${
                    currentSection === 'payment-settings'
                      ? 'text-amber-400 font-semibold bg-zinc-800'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  <span>Payment Settings</span>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">
                    Bank
                  </span>
                </button>
                <button
                  onClick={() => handleNav('admin-profile')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                    currentSection === 'admin-profile'
                      ? 'text-amber-400 font-semibold bg-zinc-800'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  Admin Profile
                </button>
                <button
                  onClick={() => handleNav('website-settings')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                    currentSection === 'website-settings'
                      ? 'text-amber-400 font-semibold bg-zinc-800'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  Website Settings
                </button>
                <button
                  onClick={() => handleNav('settings')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                    currentSection === 'settings'
                      ? 'text-amber-400 font-semibold bg-zinc-800'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                  }`}
                >
                  Preferences & Security
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer Admin Profile Card */}
        <div className="p-3 border-t border-zinc-800 bg-zinc-950/40">
          <div className="flex items-center justify-between p-2 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={
                  profile?.avatar_url ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
                }
                alt={profile?.full_name || 'Admin'}
                className="w-8 h-8 rounded-lg object-cover border border-amber-500/30 shrink-0"
              />
              <div className="truncate">
                <p className="text-xs font-semibold text-white truncate">
                  {profile?.full_name || 'Administrator'}
                </p>
                <p className="text-[10px] text-amber-400 uppercase tracking-wider truncate flex items-center gap-1">
                  <ShieldCheck className="w-2.5 h-2.5" />
                  {profile?.role || 'Admin'}
                </p>
              </div>
            </div>
            <button
              onClick={() => logout()}
              title="Sign Out"
              className="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
