import React, { useState } from 'react';
import {
  Settings,
  Bell,
  Volume2,
  VolumeX,
  Moon,
  Sun,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  Store,
  Clock,
  Coins,
  CreditCard,
  Building,
  ArrowRight,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { playNotificationSound } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { NAIRA_SYMBOL } from '../../lib/currency';
import type { NavSection } from '../layout/Sidebar';

interface SettingsViewProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
  onNavigate?: (section: NavSection) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  soundEnabled,
  onToggleSound,
  onSeedSampleData,
  seeding,
  onNavigate,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { success, info } = useToast();

  const [autoRefreshInterval, setAutoRefreshInterval] = useState('15');
  const [kitchenSoundVolume, setKitchenSoundVolume] = useState('high');

  const handleSeed = async () => {
    try {
      await onSeedSampleData();
      success('Catalog Refreshed', 'Standard Nigerian menu items and categories are now up to date.');
    } catch (err: any) {
      info('Database Status', err.message || 'Operation processed');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-500" />
            <span>System & Operational Settings</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Configure order alerts, sound effects, visual theme, and restaurant operations
          </p>
        </div>
      </div>

      {/* Payment Settings Card */}
      {onNavigate && (
        <div
          onClick={() => onNavigate('payment-settings')}
          className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 hover:border-amber-500/60 rounded-3xl p-6 shadow-xs cursor-pointer transition-all hover:shadow-md group"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-3 rounded-2xl bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20 group-hover:scale-105 transition-transform">
                <Building className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                    Payment Settings & Bank Transfer
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400">
                    Live Supabase Sync
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Manage Cash on Delivery, Nigerian bank accounts, transfer instructions, and checkout preview.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform self-end sm:self-center">
              <span>Open Payment Settings</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </div>
      )}

      {/* Notification & Sound Settings */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-500" />
          <span>Real-time Order Alerts & Kitchen Chimes</span>
        </h3>

        <div className="space-y-3 pt-2">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700">
            <div>
              <div className="font-semibold text-xs text-zinc-900 dark:text-white">
                Audio Order Notification
              </div>
              <p className="text-[11px] text-zinc-400">
                Play an instant audible chime whenever a new order or customer inquiry is received
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => playNotificationSound('order')}
                className="px-3 py-1.5 text-[11px] font-semibold bg-zinc-200 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors"
              >
                Test Sound
              </button>
              <button
                type="button"
                onClick={onToggleSound}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  soundEnabled
                    ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20'
                    : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-400'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{soundEnabled ? 'Enabled' : 'Muted'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Currency & Financial Formatting */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <Coins className="w-4 h-4 text-amber-500" />
          <span>Regional Currency & Pricing</span>
        </h3>

        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-xs text-zinc-900 dark:text-white flex items-center gap-2">
              <span>Default Storefront Currency:</span>
              <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 font-mono font-bold text-xs">
                Nigerian Naira (NGN - {NAIRA_SYMBOL})
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              All menu dish prices, delivery fees, customer receipts, and sales charts are calculated in Nigerian Naira (₦).
            </p>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs font-semibold whitespace-nowrap">
            Active Currency
          </div>
        </div>
      </div>

      {/* Appearance Settings */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          {theme === 'dark' ? <Moon className="w-4 h-4 text-amber-500" /> : <Sun className="w-4 h-4 text-amber-500" />}
          <span>Display & Dashboard Theme</span>
        </h3>

        <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700">
          <div>
            <div className="font-semibold text-xs text-zinc-900 dark:text-white">
              Color Theme Mode
            </div>
            <p className="text-[11px] text-zinc-400">
              Toggle between high-contrast dark dashboard mode or clean light mode
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="px-4 py-2 bg-zinc-200 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            <span>Active: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
        </div>
      </div>

      {/* Menu Catalog Management */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                Storefront Menu Catalog
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Populate or synchronize initial Nigerian dishes, categories, and signature combos
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-md shadow-amber-500/20 transition-all active:scale-95 disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{seeding ? 'Synchronizing...' : 'Load Standard Menu'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
