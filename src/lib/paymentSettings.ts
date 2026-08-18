import { supabase } from './supabase';
import type { PaymentSettings } from '../types/database';

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  id: 'ac4c089e-34fc-4018-883b-811839683381',
  paystack_enabled: false,
  flutterwave_enabled: false,
  bank_transfer_enabled: true,
  cash_on_delivery_enabled: true,
  cash_enabled: true,
  bank_name: 'Access Bank',
  account_name: 'MUNAJ FOODS',
  account_number: '1234567890',
  transfer_instructions:
    'Transfer the exact order amount to the account above. Your meal preparation begins immediately upon verification.',
  payment_reference_instructions:
    'Use your MUNAJ order number as the transfer reference.',
  currency: 'NGN',
  bank_logo: null,
};

const LOCAL_STORAGE_KEY = 'munaj_live_payment_settings';

/**
 * Fetch active payment settings strictly from public.payment_settings in Supabase.
 * Single source of truth for Admin Panel and Customer Website Checkout.
 */
export async function getPaymentSettings(): Promise<PaymentSettings> {
  try {
    const { data, error } = await supabase
      .from('payment_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      const isCash = Boolean(data.cash_on_delivery_enabled ?? data.cash_enabled ?? true);
      const parsed: PaymentSettings = {
        id: data.id || DEFAULT_PAYMENT_SETTINGS.id,
        paystack_enabled: Boolean(data.paystack_enabled),
        flutterwave_enabled: Boolean(data.flutterwave_enabled),
        bank_transfer_enabled: Boolean(data.bank_transfer_enabled),
        cash_on_delivery_enabled: isCash,
        cash_enabled: isCash,
        bank_name: data.bank_name || DEFAULT_PAYMENT_SETTINGS.bank_name,
        account_name: data.account_name || DEFAULT_PAYMENT_SETTINGS.account_name,
        account_number: data.account_number || DEFAULT_PAYMENT_SETTINGS.account_number,
        transfer_instructions:
          data.transfer_instructions || DEFAULT_PAYMENT_SETTINGS.transfer_instructions,
        payment_reference_instructions:
          data.payment_reference_instructions ||
          DEFAULT_PAYMENT_SETTINGS.payment_reference_instructions,
        currency: data.currency || 'NGN',
        bank_logo: data.bank_logo || null,
        created_at: data.created_at,
        updated_at: data.updated_at,
      };

      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(parsed));
      } catch {}

      return parsed;
    } else if (error) {
      console.warn('public.payment_settings fetch query returned:', error.message);
    }
  } catch (err) {
    console.warn('Error reading from public.payment_settings in Supabase:', err);
  }

  // Fallback to local cache if offline or awaiting DB migration
  try {
    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (cached) {
      return { ...DEFAULT_PAYMENT_SETTINGS, ...JSON.parse(cached) };
    }
  } catch {}

  return DEFAULT_PAYMENT_SETTINGS;
}

/**
 * Save updated payment settings exclusively to public.payment_settings in Supabase.
 * Updates the existing single row (ac4c089e-34fc-4018-883b-811839683381) or inserts it if absent.
 */
export async function savePaymentSettings(
  settings: Partial<PaymentSettings>
): Promise<{ data?: PaymentSettings; error?: string }> {
  const isCash = settings.cash_on_delivery_enabled ?? settings.cash_enabled ?? true;
  const targetId = settings.id || DEFAULT_PAYMENT_SETTINGS.id;

  const merged: PaymentSettings = {
    ...DEFAULT_PAYMENT_SETTINGS,
    ...settings,
    id: targetId,
    cash_on_delivery_enabled: Boolean(isCash),
    cash_enabled: Boolean(isCash),
    currency: 'NGN',
    updated_at: new Date().toISOString(),
  };

  const payload = {
    paystack_enabled: Boolean(merged.paystack_enabled),
    flutterwave_enabled: Boolean(merged.flutterwave_enabled),
    bank_transfer_enabled: Boolean(merged.bank_transfer_enabled),
    cash_on_delivery_enabled: Boolean(merged.cash_on_delivery_enabled),
    bank_name: merged.bank_name?.trim() || 'Access Bank',
    account_name: merged.account_name?.trim() || 'MUNAJ FOODS',
    account_number: merged.account_number?.trim() || '1234567890',
    transfer_instructions: merged.transfer_instructions?.trim() || '',
    payment_reference_instructions: merged.payment_reference_instructions?.trim() || '',
    currency: 'NGN',
    bank_logo: merged.bank_logo || null,
    updated_at: merged.updated_at,
  };

  // Always update local cache so admin and preview reflect changes immediately
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
  } catch {}

  try {
    // Attempt direct UPDATE on the target payment_settings row
    const { data: updateData, error: updateError } = await supabase
      .from('payment_settings')
      .update(payload)
      .eq('id', targetId)
      .select()
      .maybeSingle();

    if (updateError) {
      console.error('Supabase payment_settings update error:', updateError);
      return { data: merged, error: updateError.message };
    }

    if (updateData) {
      const savedResult: PaymentSettings = {
        ...merged,
        id: updateData.id,
        created_at: updateData.created_at,
        updated_at: updateData.updated_at,
      };
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(savedResult));
      } catch {}
      return { data: savedResult };
    }

    // If update did not find an existing row (0 rows updated), perform INSERT
    const { data: insertData, error: insertError } = await supabase
      .from('payment_settings')
      .insert({
        id: targetId,
        ...payload,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertError) {
      console.error('Supabase payment_settings insert error:', insertError);
      return { data: merged, error: insertError.message };
    }

    const savedResult: PaymentSettings = {
      ...merged,
      id: insertData.id,
      created_at: insertData.created_at,
      updated_at: insertData.updated_at,
    };

    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(savedResult));
    } catch {}

    return { data: savedResult };
  } catch (err: any) {
    console.error('Supabase payment_settings query exception:', err);
    return { data: merged, error: err?.message || 'An unexpected error occurred while communicating with Supabase.' };
  }
}
