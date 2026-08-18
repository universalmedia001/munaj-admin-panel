/**
 * MUNAJ Centralized Nigerian Naira (NGN) Currency Formatter
 * Formats numeric and string currency amounts consistently as Nigerian Naira (₦).
 */

const nairaFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const nairaCompactFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Format a number or numeric string as Nigerian Naira (e.g. 2500 -> ₦2,500.00)
 */
export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') return '₦0.00';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '₦0.00';
  return nairaFormatter.format(num);
}

/**
 * Alias for formatCurrency
 */
export const formatNaira = formatCurrency;

/**
 * Format rounded Naira without fractional kobo for clean metric displays if needed
 */
export function formatCurrencyCompact(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') return '₦0';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '₦0';
  return nairaCompactFormatter.format(num);
}

export const NAIRA_SYMBOL = '₦';
export const CURRENCY_CODE = 'NGN';
