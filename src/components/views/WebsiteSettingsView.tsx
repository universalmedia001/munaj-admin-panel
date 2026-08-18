import React, { useState } from 'react';
import {
  Globe,
  Save,
  Phone,
  Mail,
  MapPin,
  Truck,
  Building,
} from 'lucide-react';
import type { WebsiteSettings } from '../../types/database';
import { ImageUploader } from '../ui/ImageUploader';
import { useToast } from '../../context/ToastContext';
import { NAIRA_SYMBOL } from '../../lib/currency';

interface WebsiteSettingsViewProps {
  settings: WebsiteSettings | null;
  onSaveSettings: (settings: Partial<WebsiteSettings>) => Promise<void>;
  loading: boolean;
}

export const WebsiteSettingsView: React.FC<WebsiteSettingsViewProps> = ({
  settings,
  onSaveSettings,
}) => {
  const { success, error } = useToast();
  const [formData, setFormData] = useState<Partial<WebsiteSettings>>(() => ({
    site_name: settings?.site_name || 'MUNAJ Kitchen & Dining',
    description:
      settings?.description ||
      'Premium artisanal food ordering, grilled specialties, and express doorstep delivery.',
    logo_url: settings?.logo_url || '',
    phone: settings?.phone || '+234 801 234 5678',
    email: settings?.email || 'orders@munaj.com',
    address: settings?.address || 'Victoria Island Culinary Arts District, Lagos',
    delivery_fee: settings?.delivery_fee ?? 1000,
    currency: settings?.currency || 'NGN (₦)',
  }));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(formData);
      success(
        'Storefront Settings Saved',
        'Updated restaurant metadata and delivery parameters are live on customer app.'
      );
    } catch (err: any) {
      error('Failed to save', err.message || 'Error updating settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-500" />
            <span>Storefront & Website Settings</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Configure restaurant identity, delivery flat fees, contact information, and branding
          </p>
        </div>
      </div>

      {/* Settings Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-5">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Building className="w-4 h-4 text-amber-500" />
            <span>Brand Identity</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Restaurant / Brand Name *
              </label>
              <input
                type="text"
                required
                value={formData.site_name || ''}
                onChange={(e) => setFormData({ ...formData, site_name: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Operating Currency
              </label>
              <input
                type="text"
                required
                value={formData.currency || 'NGN (₦)'}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Storefront Tagline & Description
            </label>
            <textarea
              rows={2}
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <ImageUploader
            value={formData.logo_url || ''}
            onChange={(url) => setFormData({ ...formData, logo_url: url })}
            bucket="munaj-media"
            label="Restaurant Logo / Brand Mark"
            aspectRatio="square"
          />
        </div>

        {/* Contact & Delivery Parameters */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-5">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Truck className="w-4 h-4 text-amber-500" />
            <span>Delivery & Contact Information</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Standard Flat Delivery Fee ({NAIRA_SYMBOL})
              </label>
              <div className="relative">
                <span className="text-zinc-400 font-bold text-xs absolute left-3 top-1/2 -translate-y-1/2">
                  {NAIRA_SYMBOL}
                </span>
                <input
                  type="number"
                  step="50"
                  min="0"
                  required
                  value={formData.delivery_fee ?? 1000}
                  onChange={(e) =>
                    setFormData({ ...formData, delivery_fee: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full pl-8 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Order Hotline Phone
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full pl-8 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Support Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-8 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Kitchen & Pickup Address
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
              <textarea
                rows={2}
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-transform active:scale-95 disabled:opacity-50"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Save Storefront Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};
