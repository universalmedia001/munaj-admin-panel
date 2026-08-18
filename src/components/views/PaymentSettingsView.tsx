import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Building,
  CheckCircle2,
  AlertCircle,
  Save,
  Copy,
  Check,
  Eye,
  ShieldCheck,
  Banknote,
  ArrowRight,
  Info,
  RefreshCw,
  Sparkles,
  Smartphone,
  Landmark,
  FileCode,
  Zap,
  Globe,
} from 'lucide-react';
import type { PaymentSettings } from '../../types/database';
import { ImageUploader } from '../ui/ImageUploader';
import { useToast } from '../../context/ToastContext';
import {
  getPaymentSettings,
  savePaymentSettings,
  DEFAULT_PAYMENT_SETTINGS,
} from '../../lib/paymentSettings';

const POPULAR_NIGERIAN_BANKS = [
  'Access Bank',
  'Guaranty Trust Bank (GTBank)',
  'Zenith Bank',
  'First Bank of Nigeria',
  'United Bank for Africa (UBA)',
  'Fidelity Bank',
  'Stanbic IBTC Bank',
  'Sterling Bank',
  'Union Bank of Nigeria',
  'Wema Bank / ALAT',
  'Kuda Microfinance Bank',
  'OPay Digital Services',
  'PalmPay',
  'Moniepoint Microfinance Bank',
];

interface PaymentSettingsViewProps {
  onSaved?: (settings: PaymentSettings) => void;
}

export const PaymentSettingsView: React.FC<PaymentSettingsViewProps> = ({ onSaved }) => {
  const { success, error, info } = useToast();

  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewSelectedMethod, setPreviewSelectedMethod] = useState<'cash' | 'transfer' | 'paystack' | 'flutterwave'>('transfer');
  const [copiedAccountNumber, setCopiedAccountNumber] = useState(false);
  const [showSqlGuide, setShowSqlGuide] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  // Form field errors
  const [errors, setErrors] = useState<{
    bank_name?: string;
    account_name?: string;
    account_number?: string;
  }>({});

  // Load from Supabase (public.payment_settings) on mount
  useEffect(() => {
    let mounted = true;
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const data = await getPaymentSettings();
        if (mounted) {
          setSettings(data);
          if (data.bank_transfer_enabled) {
            setPreviewSelectedMethod('transfer');
          } else if (data.cash_on_delivery_enabled || data.cash_enabled) {
            setPreviewSelectedMethod('cash');
          } else if (data.paystack_enabled) {
            setPreviewSelectedMethod('paystack');
          } else if (data.flutterwave_enabled) {
            setPreviewSelectedMethod('flutterwave');
          }
        }
      } catch (err: any) {
        console.error('Error loading payment settings:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchSettings();
    return () => {
      mounted = false;
    };
  }, []);

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (settings.bank_transfer_enabled) {
      if (!settings.bank_name?.trim()) {
        newErrors.bank_name = 'Bank Name is required when Bank Transfer is enabled.';
      }

      if (!settings.account_name?.trim()) {
        newErrors.account_name = 'Account Name is required when Bank Transfer is enabled.';
      }

      // Nigerian NUBAN is strictly 10 digits
      const cleanedAccNum = (settings.account_number || '').trim();
      if (!cleanedAccNum) {
        newErrors.account_number = 'Bank Account Number is required.';
      } else if (!/^\d{10}$/.test(cleanedAccNum)) {
        newErrors.account_number = 'Invalid Account Number. Please enter exactly 10 digits (no letters, spaces, or symbols).';
      }
    }

    const hasAnyMethod =
      settings.cash_on_delivery_enabled ||
      settings.cash_enabled ||
      settings.bank_transfer_enabled ||
      settings.paystack_enabled ||
      settings.flutterwave_enabled;

    if (!hasAnyMethod) {
      error(
        'Payment Method Required',
        'You must enable at least one payment method (Cash on Delivery, Bank Transfer, Paystack, or Flutterwave) for customer checkout.'
      );
      return false;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSaving(true);
    try {
      const result = await savePaymentSettings(settings);

      if (result.error) {
        error('Unable to save payment settings. Please try again.', result.error);
      } else if (result.data) {
        setSettings(result.data);
        success(
          'Payment settings updated successfully.',
          'Customer checkout and bank transfer instructions have been updated in Supabase.'
        );
        if (onSaved) onSaved(result.data);
      }
    } catch (err: any) {
      error('Unable to save payment settings. Please try again.', err?.message);
    } finally {
      setSaving(false);
    }
  };

  const copyToClipboard = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedAccountNumber(true);
    info('Account Number Copied', text);
    setTimeout(() => setCopiedAccountNumber(false), 2500);
  };

  const sqlCode = `-- SQL to configure public.payment_settings in Supabase
CREATE TABLE IF NOT EXISTS public.payment_settings (
    id UUID PRIMARY KEY DEFAULT 'ac4c089e-34fc-4018-883b-811839683381'::uuid,
    paystack_enabled BOOLEAN NOT NULL DEFAULT false,
    flutterwave_enabled BOOLEAN NOT NULL DEFAULT false,
    bank_transfer_enabled BOOLEAN NOT NULL DEFAULT true,
    cash_on_delivery_enabled BOOLEAN NOT NULL DEFAULT true,
    bank_name TEXT NOT NULL DEFAULT 'Access Bank',
    account_name TEXT NOT NULL DEFAULT 'MUNAJ FOODS',
    account_number TEXT NOT NULL DEFAULT '1234567890',
    transfer_instructions TEXT DEFAULT 'Transfer the exact order amount to the account above.',
    payment_reference_instructions TEXT DEFAULT 'Use your MUNAJ order number as the transfer reference.',
    currency TEXT NOT NULL DEFAULT 'NGN',
    bank_logo TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'superadmin')
  );
$$;

DROP POLICY IF EXISTS "Public can view payment settings" ON public.payment_settings;
CREATE POLICY "Public can view payment settings"
    ON public.payment_settings FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Admins can insert payment settings" ON public.payment_settings;
CREATE POLICY "Admins can insert payment settings"
    ON public.payment_settings FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_admin() OR
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE public.profiles.id = auth.uid()
            AND public.profiles.role IN ('admin', 'superadmin')
        )
    );

DROP POLICY IF EXISTS "Admins can update payment settings" ON public.payment_settings;
CREATE POLICY "Admins can update payment settings"
    ON public.payment_settings FOR UPDATE
    TO authenticated
    USING (
        public.is_admin() OR
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE public.profiles.id = auth.uid()
            AND public.profiles.role IN ('admin', 'superadmin')
        )
    )
    WITH CHECK (
        public.is_admin() OR
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE public.profiles.id = auth.uid()
            AND public.profiles.role IN ('admin', 'superadmin')
        )
    );

DROP POLICY IF EXISTS "Admins can delete payment settings" ON public.payment_settings;
CREATE POLICY "Admins can delete payment settings"
    ON public.payment_settings FOR DELETE
    TO authenticated
    USING (
        public.is_admin() OR
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE public.profiles.id = auth.uid()
            AND public.profiles.role IN ('admin', 'superadmin')
        )
    );

INSERT INTO public.payment_settings (
    id,
    paystack_enabled,
    flutterwave_enabled,
    bank_transfer_enabled,
    cash_on_delivery_enabled,
    bank_name,
    account_name,
    account_number,
    transfer_instructions,
    payment_reference_instructions,
    currency
) VALUES (
    'ac4c089e-34fc-4018-883b-811839683381',
    false,
    false,
    true,
    true,
    'Access Bank',
    'MUNAJ FOODS',
    '1234567890',
    'Transfer the exact order amount to the account above. Your meal preparation begins immediately upon verification.',
    'Use your MUNAJ order number as the transfer reference.',
    'NGN'
)
ON CONFLICT (id) DO UPDATE SET
    bank_transfer_enabled = EXCLUDED.bank_transfer_enabled,
    cash_on_delivery_enabled = EXCLUDED.cash_on_delivery_enabled,
    bank_name = EXCLUDED.bank_name,
    account_name = EXCLUDED.account_name,
    account_number = EXCLUDED.account_number,
    transfer_instructions = EXCLUDED.transfer_instructions,
    payment_reference_instructions = EXCLUDED.payment_reference_instructions,
    currency = EXCLUDED.currency,
    updated_at = timezone('utc'::text, now());`;

  const copySql = () => {
    navigator.clipboard.writeText(sqlCode);
    setSqlCopied(true);
    info('SQL Copied to Clipboard', 'You can now paste and execute this in Supabase SQL Editor.');
    setTimeout(() => setSqlCopied(false), 2000);
  };

  const isCashActive = settings.cash_on_delivery_enabled || settings.cash_enabled;

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Top Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-900 dark:text-white">
                Payment Settings
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                Manage the payment methods and bank transfer information customers see during checkout.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowSqlGuide(!showSqlGuide)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileCode className="w-4 h-4 text-amber-500" />
            <span>{showSqlGuide ? 'Hide Supabase SQL' : 'Supabase SQL Setup'}</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              setLoading(true);
              const data = await getPaymentSettings();
              setSettings(data);
              setLoading(false);
              success('Refreshed', 'Loaded latest settings from public.payment_settings.');
            }}
            disabled={loading || saving}
            className="p-2.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            title="Refresh from database"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Collapsible Supabase SQL Setup Helper */}
      {showSqlGuide && (
        <div className="bg-zinc-900 text-zinc-100 border border-zinc-800 rounded-3xl p-6 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-bold text-white">
                Supabase SQL: public.payment_settings Table & RLS Policies
              </h3>
            </div>
            <button
              type="button"
              onClick={copySql}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95"
            >
              {sqlCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{sqlCopied ? 'SQL Copied!' : 'Copy SQL Script'}</span>
            </button>
          </div>
          <p className="text-xs text-zinc-400">
            Execute this script in <strong className="text-amber-300">Supabase → SQL Editor</strong> to ensure the <code className="text-amber-300 font-mono">public.payment_settings</code> table and admin RLS permissions are active.
          </p>
          <pre className="bg-zinc-950 p-4 rounded-2xl text-[11px] font-mono text-zinc-300 overflow-x-auto border border-zinc-800 leading-relaxed">
            {sqlCode}
          </pre>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Settings Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleSave} className="space-y-6">
            {/* SECTION 1: PAYMENT METHODS */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-5">
              <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-amber-500" />
                  <span>PAYMENT METHODS</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Control which payment gateways and methods are visible to customers during checkout.
                </p>
              </div>

              <div className="space-y-3.5">
                {/* Cash on Delivery Toggle */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mt-0.5">
                      <Banknote className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-zinc-900 dark:text-white">
                        Cash on Delivery
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Allow customers to pay physically in cash or POS on delivery.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isCashActive}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        cash_on_delivery_enabled: !isCashActive,
                        cash_enabled: !isCashActive,
                      }))
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isCashActive ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        isCashActive ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Bank Transfer Toggle */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mt-0.5">
                      <Building className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-zinc-900 dark:text-white">
                        Bank Transfer
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Accept direct Nigerian bank transfers to your designated business account.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.bank_transfer_enabled}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        bank_transfer_enabled: !prev.bank_transfer_enabled,
                      }))
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      settings.bank_transfer_enabled
                        ? 'bg-amber-500'
                        : 'bg-zinc-300 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        settings.bank_transfer_enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Paystack Toggle */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 mt-0.5">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-zinc-900 dark:text-white">
                        Paystack
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Accept debit cards, USSD, Apple Pay, and bank transfers via Paystack gateway.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.paystack_enabled}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        paystack_enabled: !prev.paystack_enabled,
                      }))
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      settings.paystack_enabled
                        ? 'bg-blue-500'
                        : 'bg-zinc-300 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        settings.paystack_enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Flutterwave Toggle */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 mt-0.5">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-zinc-900 dark:text-white">
                        Flutterwave
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Accept card payments, Barter, mobile money, and transfers via Flutterwave.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.flutterwave_enabled}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        flutterwave_enabled: !prev.flutterwave_enabled,
                      }))
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      settings.flutterwave_enabled
                        ? 'bg-orange-500'
                        : 'bg-zinc-300 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        settings.flutterwave_enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* SECTION 2: BANK TRANSFER DETAILS */}
            <div
              className={`bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-5 transition-opacity ${
                !settings.bank_transfer_enabled ? 'opacity-60' : 'opacity-100'
              }`}
            >
              <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white flex items-center gap-2">
                    <Building className="w-4 h-4 text-amber-500" />
                    <span>BANK TRANSFER DETAILS</span>
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Enter the official receiving account details shown to customers during checkout.
                  </p>
                </div>
                {!settings.bank_transfer_enabled && (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-400">
                    Disabled on Checkout
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {/* Bank Name */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Bank Name {settings.bank_transfer_enabled && <span className="text-red-500">*</span>}
                  </label>
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      list="nigerian-banks-list"
                      disabled={!settings.bank_transfer_enabled}
                      value={settings.bank_name}
                      onChange={(e) => {
                        setSettings({ ...settings, bank_name: e.target.value });
                        if (errors.bank_name) setErrors({ ...errors, bank_name: undefined });
                      }}
                      placeholder="e.g. Access Bank, GTBank, Zenith Bank"
                      className={`w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border ${
                        errors.bank_name
                          ? 'border-red-500 focus:ring-red-500'
                          : 'border-zinc-200 dark:border-zinc-700 focus:border-amber-500'
                      } rounded-xl text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none`}
                    />
                    <datalist id="nigerian-banks-list">
                      {POPULAR_NIGERIAN_BANKS.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                    {errors.bank_name && (
                      <p className="text-[11px] text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        <span>{errors.bank_name}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Account Name */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Account Name {settings.bank_transfer_enabled && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="text"
                    disabled={!settings.bank_transfer_enabled}
                    value={settings.account_name}
                    onChange={(e) => {
                      setSettings({ ...settings, account_name: e.target.value });
                      if (errors.account_name) setErrors({ ...errors, account_name: undefined });
                    }}
                    placeholder="e.g. MUNAJ FOODS"
                    className={`w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border ${
                      errors.account_name
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-zinc-200 dark:border-zinc-700 focus:border-amber-500'
                    } rounded-xl text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none`}
                  />
                  {errors.account_name && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{errors.account_name}</span>
                    </p>
                  )}
                </div>

                {/* Account Number */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Account Number (10 Digits) {settings.bank_transfer_enabled && <span className="text-red-500">*</span>}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      maxLength={10}
                      inputMode="numeric"
                      disabled={!settings.bank_transfer_enabled}
                      value={settings.account_number}
                      onChange={(e) => {
                        // Strictly digits only (no letters, spaces, or symbols)
                        const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setSettings({ ...settings, account_number: digitsOnly });
                        if (errors.account_number) setErrors({ ...errors, account_number: undefined });
                      }}
                      placeholder="e.g. 1234567890"
                      className={`w-full font-mono text-sm tracking-wider px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border ${
                        errors.account_number
                          ? 'border-red-500 focus:ring-red-500'
                          : 'border-zinc-200 dark:border-zinc-700 focus:border-amber-500'
                      } rounded-xl text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none`}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-zinc-400">
                      {settings.account_number.length}/10 digits
                    </div>
                  </div>
                  {errors.account_number ? (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{errors.account_number}</span>
                    </p>
                  ) : (
                    <p className="text-[10px] text-zinc-400 mt-1">
                      Must be exactly 10 digits for Nigerian bank transfers.
                    </p>
                  )}
                </div>

                {/* Transfer Instructions */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Transfer Instructions
                  </label>
                  <textarea
                    rows={2}
                    disabled={!settings.bank_transfer_enabled}
                    value={settings.transfer_instructions || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, transfer_instructions: e.target.value })
                    }
                    placeholder="e.g. Transfer the exact order amount to the account above."
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-amber-500 leading-relaxed"
                  />
                </div>

                {/* Payment Reference Instructions */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Payment Reference Instructions
                  </label>
                  <textarea
                    rows={2}
                    disabled={!settings.bank_transfer_enabled}
                    value={settings.payment_reference_instructions || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payment_reference_instructions: e.target.value,
                      })
                    }
                    placeholder="e.g. Use your MUNAJ order number as the transfer reference."
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-amber-500 leading-relaxed"
                  />
                </div>

                {/* Optional Bank Logo */}
                <div>
                  <ImageUploader
                    value={settings.bank_logo || ''}
                    onChange={(url) => setSettings({ ...settings, bank_logo: url })}
                    bucket="munaj-media"
                    label="Bank Logo / Brand Icon (Optional)"
                    aspectRatio="square"
                  />
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex items-center justify-between pt-2">
              <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-amber-500" />
                <span>Saved directly to public.payment_settings in Supabase.</span>
              </div>

              <button
                type="submit"
                disabled={saving || loading}
                className="px-7 py-3 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-extrabold uppercase tracking-wider rounded-2xl text-xs flex items-center gap-2 shadow-lg shadow-amber-500/25 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>SAVE PAYMENT SETTINGS</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Live Interactive Customer Checkout Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="sticky top-20 space-y-4">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-amber-500" />
                <span>CUSTOMER CHECKOUT PREVIEW</span>
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-semibold border border-emerald-500/20">
                Live Simulation
              </span>
            </div>

            {/* Simulated Smartphone / Checkout Card */}
            <div className="bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    Checkout Payment Step
                  </span>
                </div>
                <span className="text-[10px] font-mono text-zinc-400">Order #ORD-8492</span>
              </div>

              {/* Order total header */}
              <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-zinc-400 block uppercase font-medium">
                    Order Total Due
                  </span>
                  <span className="text-base font-black text-amber-600 dark:text-amber-400">
                    ₦12,500.00
                  </span>
                </div>
                <span className="text-[10px] px-2 py-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg font-bold">
                  2 Items + Delivery
                </span>
              </div>

              {/* Payment Methods Selection */}
              <div>
                <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block mb-2">
                  Select Payment Option:
                </span>

                {!isCashActive && !settings.bank_transfer_enabled && !settings.paystack_enabled && !settings.flutterwave_enabled ? (
                  <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-center text-xs text-red-500">
                    No payment methods currently active. Enable at least one option to allow customer checkout.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {/* Cash Option */}
                    {isCashActive && (
                      <div
                        onClick={() => setPreviewSelectedMethod('cash')}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                          previewSelectedMethod === 'cash'
                            ? 'bg-amber-500/10 border-amber-500 text-zinc-900 dark:text-white shadow-xs'
                            : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="checkout_preview_payment"
                            checked={previewSelectedMethod === 'cash'}
                            onChange={() => setPreviewSelectedMethod('cash')}
                            className="text-amber-500 focus:ring-amber-500"
                          />
                          <div>
                            <div className="font-bold text-xs flex items-center gap-1.5">
                              <Banknote className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Cash on Delivery</span>
                            </div>
                            <p className="text-[10px] text-zinc-400 mt-0.5">
                              Pay in cash or POS upon delivery receipt.
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                          Available
                        </span>
                      </div>
                    )}

                    {/* Bank Transfer Option */}
                    {settings.bank_transfer_enabled && (
                      <div
                        onClick={() => setPreviewSelectedMethod('transfer')}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                          previewSelectedMethod === 'transfer'
                            ? 'bg-amber-500/10 border-amber-500 text-zinc-900 dark:text-white shadow-xs'
                            : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="checkout_preview_payment"
                              checked={previewSelectedMethod === 'transfer'}
                              onChange={() => setPreviewSelectedMethod('transfer')}
                              className="text-amber-500 focus:ring-amber-500"
                            />
                            <div>
                              <div className="font-bold text-xs flex items-center gap-1.5">
                                <Building className="w-3.5 h-3.5 text-amber-500" />
                                <span>Direct Bank Transfer</span>
                              </div>
                              <p className="text-[10px] text-zinc-400 mt-0.5">
                                Transfer to our verified Nigerian bank account.
                              </p>
                            </div>
                          </div>
                          {settings.bank_logo ? (
                            <img
                              src={settings.bank_logo}
                              alt="Bank Logo"
                              className="w-6 h-6 rounded-md object-contain border border-zinc-200 dark:border-zinc-700"
                            />
                          ) : (
                            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded-md">
                              Instant
                            </span>
                          )}
                        </div>

                        {/* Expanded Bank Details Box in Checkout */}
                        {previewSelectedMethod === 'transfer' && (
                          <div className="mt-3 pt-3 border-t border-amber-500/20 space-y-3 text-xs">
                            {/* Stylized Bank Card */}
                            <div className="p-4 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-950 text-white border border-zinc-800 shadow-md space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] uppercase tracking-wider text-amber-400 font-bold">
                                  {settings.bank_name || 'Access Bank'}
                                </span>
                                {settings.bank_logo && (
                                  <img
                                    src={settings.bank_logo}
                                    alt="Logo"
                                    className="w-5 h-5 rounded-sm object-contain"
                                  />
                                )}
                              </div>

                              <div>
                                <span className="text-[9px] uppercase tracking-wider text-zinc-400 block">
                                  Account Name
                                </span>
                                <div className="font-bold text-xs text-zinc-100">
                                  {settings.account_name || 'MUNAJ FOODS'}
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80">
                                <div>
                                  <span className="text-[9px] uppercase tracking-wider text-zinc-400 block">
                                    Account Number
                                  </span>
                                  <div className="font-mono text-sm font-black tracking-widest text-amber-400">
                                    {settings.account_number || '1234567890'}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    copyToClipboard(settings.account_number);
                                  }}
                                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 text-[10px] font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                                >
                                  {copiedAccountNumber ? (
                                    <Check className="w-3.5 h-3.5 text-zinc-950" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5 text-zinc-950" />
                                  )}
                                  <span>{copiedAccountNumber ? 'Copied!' : 'Copy Account Number'}</span>
                                </button>
                              </div>
                            </div>

                            {/* Transfer instructions quote */}
                            {settings.transfer_instructions && (
                              <div className="text-[10px] text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/80 p-2.5 rounded-xl leading-relaxed">
                                💡 <span className="font-semibold text-zinc-700 dark:text-zinc-300">Instructions: </span>
                                {settings.transfer_instructions}
                              </div>
                            )}

                            {/* Reference instructions */}
                            {settings.payment_reference_instructions && (
                              <div className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2.5 rounded-xl leading-relaxed border border-amber-500/20">
                                📌 <span className="font-semibold">Payment Reference: </span>
                                {settings.payment_reference_instructions}
                              </div>
                            )}

                            {/* Simulated "I've Made the Transfer" Button */}
                            <div className="pt-1">
                              <div className="w-full py-2.5 bg-amber-500 text-zinc-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 cursor-default">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>I've Made the Transfer</span>
                              </div>
                              <p className="text-[9px] text-center text-zinc-400 mt-1">
                                (Updates order to "Awaiting Verification" in Admin Panel)
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Paystack Option */}
                    {settings.paystack_enabled && (
                      <div
                        onClick={() => setPreviewSelectedMethod('paystack')}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                          previewSelectedMethod === 'paystack'
                            ? 'bg-blue-500/10 border-blue-500 text-zinc-900 dark:text-white shadow-xs'
                            : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="checkout_preview_payment"
                            checked={previewSelectedMethod === 'paystack'}
                            onChange={() => setPreviewSelectedMethod('paystack')}
                            className="text-blue-500 focus:ring-blue-500"
                          />
                          <div>
                            <div className="font-bold text-xs flex items-center gap-1.5">
                              <Zap className="w-3.5 h-3.5 text-blue-500" />
                              <span>Paystack (Cards / USSD / Apple Pay)</span>
                            </div>
                            <p className="text-[10px] text-zinc-400 mt-0.5">
                              Instant checkout via Paystack secure gateway.
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md">
                          Live
                        </span>
                      </div>
                    )}

                    {/* Flutterwave Option */}
                    {settings.flutterwave_enabled && (
                      <div
                        onClick={() => setPreviewSelectedMethod('flutterwave')}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                          previewSelectedMethod === 'flutterwave'
                            ? 'bg-orange-500/10 border-orange-500 text-zinc-900 dark:text-white shadow-xs'
                            : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="checkout_preview_payment"
                            checked={previewSelectedMethod === 'flutterwave'}
                            onChange={() => setPreviewSelectedMethod('flutterwave')}
                            className="text-orange-500 focus:ring-orange-500"
                          />
                          <div>
                            <div className="font-bold text-xs flex items-center gap-1.5">
                              <Globe className="w-3.5 h-3.5 text-orange-500" />
                              <span>Flutterwave</span>
                            </div>
                            <p className="text-[10px] text-zinc-400 mt-0.5">
                              Pay securely with card, bank account, or Barter.
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-md">
                          Live
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Information card */}
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400 space-y-1.5">
              <div className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Single Source of Truth: public.payment_settings</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                The customer website checkout reads directly from <code className="text-amber-400 font-mono">public.payment_settings</code>. All changes made in the Admin Panel reflect on the customer website.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
