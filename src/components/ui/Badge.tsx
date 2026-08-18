import React from 'react';
import type { OrderStatus, PaymentStatus, TicketStatus, TicketPriority } from '../../types/database';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'amber';
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
}) => {
  const variantStyles = {
    default: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700',
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    danger: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
    info: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
    purple: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
    amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  }[variant];

  const dotColors = {
    default: 'bg-zinc-400',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-red-500',
    info: 'bg-sky-500',
    purple: 'bg-purple-500',
    amber: 'bg-amber-500',
  }[variant];

  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 font-medium',
    md: 'text-xs px-2.5 py-1 font-medium',
    lg: 'text-sm px-3 py-1.5 font-semibold',
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${variantStyles} ${sizeStyles}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColors}`} />}
      {children}
    </span>
  );
};

export const OrderStatusBadge: React.FC<{ status: OrderStatus | string }> = ({ status }) => {
  const getVariant = (st: string) => {
    switch (st) {
      case 'Pending':
        return 'warning';
      case 'Confirmed':
        return 'info';
      case 'Preparing':
        return 'purple';
      case 'Ready':
        return 'amber';
      case 'Out for Delivery':
        return 'info';
      case 'Delivered':
        return 'success';
      case 'Cancelled':
        return 'danger';
      default:
        return 'default';
    }
  };

  return (
    <Badge variant={getVariant(status)} dot>
      {status}
    </Badge>
  );
};

export const PaymentStatusBadge: React.FC<{
  status: PaymentStatus | string;
  isBankTransfer?: boolean;
}> = ({ status, isBankTransfer }) => {
  const norm = (status || '').toLowerCase().trim();

  let variant: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'amber' = 'default';
  let label = status || 'Pending';

  if (norm === 'paid' || norm === 'verified') {
    variant = 'success';
    label = 'Paid / Verified';
  } else if (norm === 'awaiting_verification' || norm === 'transfer_pending' || (isBankTransfer && norm === 'pending')) {
    variant = 'amber';
    label = 'Awaiting Verification';
  } else if (norm === 'pending') {
    variant = 'warning';
    label = 'Pending';
  } else if (norm === 'failed' || norm === 'rejected') {
    variant = 'danger';
    label = 'Failed / Rejected';
  } else if (norm === 'refunded') {
    variant = 'purple';
    label = 'Refunded';
  }

  return (
    <Badge variant={variant} dot={variant === 'amber' || variant === 'warning'}>
      {label}
    </Badge>
  );
};

export const TicketStatusBadge: React.FC<{ status: TicketStatus | string }> = ({ status }) => {
  const getVariant = (st: string) => {
    switch (st) {
      case 'Open':
        return 'warning';
      case 'In Progress':
        return 'info';
      case 'Resolved':
        return 'success';
      case 'Closed':
        return 'default';
      default:
        return 'default';
    }
  };

  return (
    <Badge variant={getVariant(status)} dot>
      {status}
    </Badge>
  );
};

export const TicketPriorityBadge: React.FC<{ priority: TicketPriority | string }> = ({ priority }) => {
  const getVariant = (pr: string) => {
    switch (pr) {
      case 'Urgent':
        return 'danger';
      case 'High':
        return 'warning';
      case 'Medium':
        return 'info';
      case 'Low':
        return 'default';
      default:
        return 'default';
    }
  };

  return <Badge variant={getVariant(priority)}>{priority}</Badge>;
};
