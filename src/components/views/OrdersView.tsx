import React, { useState } from 'react';
import {
  ShoppingBag,
  Search,
  Eye,
  XCircle,
  Printer,
  Phone,
  MapPin,
  User,
  Utensils,
  ChevronDown,
  Building,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Banknote,
  ShieldAlert,
  Check,
  X,
  CreditCard,
} from 'lucide-react';
import type { Order, OrderStatus, PaymentStatus } from '../../types/database';
import { OrderStatusBadge, PaymentStatusBadge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, NAIRA_SYMBOL } from '../../lib/currency';

interface OrdersViewProps {
  orders: Order[];
  activeFilter?: string;
  onFilterChange: (filter: string) => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onUpdatePaymentStatus: (orderId: string, status: PaymentStatus) => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  activeFilter = 'all',
  onFilterChange,
  onUpdateStatus,
  onUpdatePaymentStatus,
  onCancelOrder,
}) => {
  const { success, error } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [updating, setUpdating] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'total-desc' | 'total-asc'>('newest');

  const isBankTransferOrder = (order: Order): boolean => {
    const method = (order.payment_method || '').toLowerCase();
    return method.includes('transfer') || method.includes('bank');
  };

  const isAwaitingBankVerification = (order: Order): boolean => {
    if (!isBankTransferOrder(order)) return false;
    const status = (order.payment_status || '').toLowerCase();
    return status === 'pending' || status === 'awaiting_verification' || status === 'transfer_pending';
  };

  const awaitingTransferCount = orders.filter((o) => isAwaitingBankVerification(o)).length;

  const statusList: { label: string; value: string; count: number; badgeColor?: string }[] = [
    { label: 'All Orders', value: 'all', count: orders.length },
    {
      label: 'Bank Verification Required',
      value: 'awaiting_transfer',
      count: awaitingTransferCount,
      badgeColor: 'bg-amber-500 text-zinc-950',
    },
    {
      label: 'Pending',
      value: 'Pending',
      count: orders.filter((o) => (o.order_status || o.status) === 'Pending' || (o.order_status || o.status) === 'pending').length,
    },
    {
      label: 'Confirmed',
      value: 'Confirmed',
      count: orders.filter((o) => (o.order_status || o.status) === 'Confirmed' || (o.order_status || o.status) === 'confirmed').length,
    },
    {
      label: 'Preparing',
      value: 'Preparing',
      count: orders.filter((o) => (o.order_status || o.status) === 'Preparing' || (o.order_status || o.status) === 'preparing').length,
    },
    {
      label: 'Ready',
      value: 'Ready',
      count: orders.filter((o) => (o.order_status || o.status) === 'Ready' || (o.order_status || o.status) === 'ready').length,
    },
    {
      label: 'Out for Delivery',
      value: 'Out for Delivery',
      count: orders.filter((o) => (o.order_status || o.status) === 'Out for Delivery' || (o.order_status || o.status) === 'out_for_delivery').length,
    },
    {
      label: 'Delivered',
      value: 'Delivered',
      count: orders.filter((o) => (o.order_status || o.status) === 'Delivered' || (o.order_status || o.status) === 'delivered').length,
    },
    {
      label: 'Cancelled',
      value: 'Cancelled',
      count: orders.filter((o) => (o.order_status || o.status) === 'Cancelled' || (o.order_status || o.status) === 'cancelled').length,
    },
  ];

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await onUpdateStatus(orderId, newStatus);
      success('Order Updated', `Order status changed to "${newStatus}"`);
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, order_status: newStatus, status: newStatus } : null));
      }
    } catch (err: any) {
      error('Update Failed', err.message || 'Failed to update order status');
    }
  };

  const handlePaymentStatusChange = async (orderId: string, newPayment: PaymentStatus) => {
    setVerifyingId(orderId);
    try {
      await onUpdatePaymentStatus(orderId, newPayment);
      if (newPayment === 'paid') {
        success('Payment Verified', 'Bank transfer verified successfully. Order marked as Paid.');
      } else if (newPayment === 'failed') {
        success('Payment Rejected', 'Payment status updated to Failed/Rejected.');
      } else {
        success('Payment Updated', `Payment marked as "${newPayment}"`);
      }

      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, payment_status: newPayment } : null));
      }
    } catch (err: any) {
      error('Update Failed', err.message || 'Failed to update payment status');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setUpdating(true);
    try {
      await onCancelOrder(cancelTarget.id);
      success('Order Cancelled', `Order #${cancelTarget.order_number} has been cancelled.`);
      setCancelTarget(null);
      if (selectedOrder && selectedOrder.id === cancelTarget.id) {
        setSelectedOrder((prev) => (prev ? { ...prev, order_status: 'Cancelled', status: 'Cancelled' } : null));
      }
    } catch (err: any) {
      error('Cancel Failed', err.message || 'Failed to cancel order');
    } finally {
      setUpdating(false);
    }
  };

  const printReceipt = () => {
    window.print();
  };

  const filteredOrders = orders
    .filter((order) => {
      let matchesStatus = true;
      if (activeFilter === 'awaiting_transfer') {
        matchesStatus = isAwaitingBankVerification(order);
      } else if (activeFilter !== 'all') {
        const orderSt = (order.order_status || order.status || '').toLowerCase();
        matchesStatus = orderSt === activeFilter.toLowerCase();
      }

      const q = searchQuery.toLowerCase();
      const matchesQuery =
        String(order.order_number || '').toLowerCase().includes(q) ||
        (order.customer_name && order.customer_name.toLowerCase().includes(q)) ||
        (order.customer_phone && order.customer_phone.toLowerCase().includes(q)) ||
        (order.delivery_address && order.delivery_address.toLowerCase().includes(q)) ||
        (order.payment_method && order.payment_method.toLowerCase().includes(q));

      return matchesStatus && matchesQuery;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      }
      if (sortBy === 'total-desc') {
        return (Number(b.total) || 0) - (Number(a.total) || 0);
      }
      if (sortBy === 'total-asc') {
        return (Number(a.total) || 0) - (Number(b.total) || 0);
      }
      return 0;
    });

  return (
    <div className="space-y-6">
      {/* Top Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-500" />
            <span>Orders Management</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Real-time live queue, bank transfer verification, and kitchen dispatch tracking
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order #, customer, phone..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:border-amber-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 text-xs rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-amber-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="total-desc">Highest Total</option>
            <option value="total-asc">Lowest Total</option>
          </select>
        </div>
      </div>

      {/* Awaiting Bank Verification Alert Banner */}
      {awaitingTransferCount > 0 && activeFilter !== 'awaiting_transfer' && (
        <div
          onClick={() => onFilterChange('awaiting_transfer')}
          className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 cursor-pointer hover:bg-amber-500/15 transition-all flex items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500 text-zinc-950 font-bold shrink-0">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-xs text-zinc-900 dark:text-white flex items-center gap-2">
                <span>TRANSFER VERIFICATION REQUIRED</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-zinc-950">
                  {awaitingTransferCount} {awaitingTransferCount === 1 ? 'Order' : 'Orders'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                Customers have placed orders via Bank Transfer awaiting admin payment verification. Click to review.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-xs rounded-xl whitespace-nowrap shadow-sm"
          >
            Review Pending Transfers
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {statusList.map((item) => (
          <button
            key={item.value}
            onClick={() => onFilterChange(item.value)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
              activeFilter === item.value
                ? 'bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20'
                : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800'
            }`}
          >
            <span>{item.label}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeFilter === item.value
                  ? 'bg-zinc-950/20 text-zinc-950'
                  : item.badgeColor || 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
              }`}
            >
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {/* Orders Table */}
      {filteredOrders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No Orders Found"
          description={
            searchQuery
              ? `No orders matching "${searchQuery}".`
              : activeFilter === 'awaiting_transfer'
              ? 'No bank transfer orders currently awaiting verification.'
              : `No orders found in category "${activeFilter}".`
          }
          actionLabel="Clear Filter"
          onAction={() => {
            setSearchQuery('');
            onFilterChange('all');
          }}
        />
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Order #</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total Amount</th>
                  <th className="py-3.5 px-4">Payment Info</th>
                  <th className="py-3.5 px-4">Order Status</th>
                  <th className="py-3.5 px-4 text-right">Verification & Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredOrders.map((order) => {
                  const itemCount =
                    order.items?.reduce((acc, it) => acc + (it.quantity || 1), 0) ||
                    order.items?.length ||
                    1;
                  const isTransfer = isBankTransferOrder(order);
                  const isAwaiting = isAwaitingBankVerification(order);

                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className={`cursor-pointer transition-colors ${
                        isAwaiting
                          ? 'bg-amber-500/5 hover:bg-amber-500/10'
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      {/* Order Number & Timestamp */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                          <span>#{order.order_number || order.id.slice(0, 6)}</span>
                          {isAwaiting && (
                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                          )}
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">
                          {order.created_at
                            ? new Date(order.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true,
                              })
                            : 'Just now'}
                        </div>
                      </td>

                      {/* Customer info */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-zinc-900 dark:text-white">
                          {order.customer_name || 'Customer'}
                        </div>
                        <div className="text-[10px] text-zinc-400 truncate max-w-[140px]">
                          {order.customer_phone || order.delivery_address || 'Lagos, Nigeria'}
                        </div>
                      </td>

                      {/* Items */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-zinc-700 dark:text-zinc-300">
                          {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate max-w-[160px]">
                          {order.items?.map((it) => it.food_name).join(', ') || 'Assorted Meals'}
                        </div>
                      </td>

                      {/* Amount in Nigerian Naira */}
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-sm text-zinc-900 dark:text-white">
                          {formatCurrency(order.total)}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          Fee: {formatCurrency(order.delivery_fee || 0)}
                        </div>
                      </td>

                      {/* Payment Method & Status */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <PaymentStatusBadge
                            status={order.payment_status}
                            isBankTransfer={isTransfer}
                          />
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 font-medium">
                            {isTransfer ? (
                              <Building className="w-3 h-3 text-amber-500" />
                            ) : (
                              <Banknote className="w-3 h-3 text-emerald-500" />
                            )}
                            <span>{order.payment_method || (isTransfer ? 'Bank Transfer' : 'Pay on Delivery')}</span>
                          </div>
                        </div>
                      </td>

                      {/* Status select */}
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={order.order_status || order.status || 'Pending'}
                          onChange={(e) =>
                            handleStatusChange(order.id, e.target.value as OrderStatus)
                          }
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Preparing">Preparing</option>
                          <option value="Ready">Ready</option>
                          <option value="Out for Delivery">Out for Delivery</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>

                      {/* Verification & Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          {/* Quick Verify Button for Bank Transfers awaiting verification */}
                          {isAwaiting && (
                            <button
                              type="button"
                              disabled={verifyingId === order.id}
                              onClick={() => handlePaymentStatusChange(order.id, 'paid')}
                              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-lg text-[10px] flex items-center gap-1 shadow-sm transition-all active:scale-95 disabled:opacity-50"
                              title="Verify Bank Transfer Received"
                            >
                              <Check className="w-3 h-3" />
                              <span>Verify</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-amber-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            title="View Full Details & Slip"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {(order.order_status || order.status) !== 'Cancelled' &&
                            (order.order_status || order.status) !== 'Delivered' && (
                              <button
                                type="button"
                                onClick={() => setCancelTarget(order)}
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                title="Cancel Order"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Details & Receipt Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order Details #${selectedOrder?.order_number || selectedOrder?.id.slice(0, 6)}`}
        subtitle="Complete receipt, payment verification, and delivery logistics."
        maxWidth="3xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            {/* BANK TRANSFER VERIFICATION CALLOUT (If Bank Transfer and awaiting verification) */}
            {isBankTransferOrder(selectedOrder) && isAwaitingBankVerification(selectedOrder) && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/5 border-2 border-amber-500/40 space-y-3 animate-in fade-in duration-200">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-amber-500 text-zinc-950 font-black shrink-0 mt-0.5">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-extrabold text-xs uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        TRANSFER VERIFICATION REQUIRED
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-1 leading-relaxed">
                        Customer selected <strong>Bank Transfer</strong> ({formatCurrency(selectedOrder.total)}). Verify funds arrival in your Nigerian bank account before confirming preparation.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={verifyingId === selectedOrder.id}
                      onClick={() => handlePaymentStatusChange(selectedOrder.id, 'paid')}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verify Payment</span>
                    </button>
                    <button
                      type="button"
                      disabled={verifyingId === selectedOrder.id}
                      onClick={() => handlePaymentStatusChange(selectedOrder.id, 'failed')}
                      className="px-3 py-2 bg-zinc-200 hover:bg-red-500/20 hover:text-red-500 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                    >
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Top Status & Payment Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700">
              {/* Order Status */}
              <div>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold block">
                  Order Status
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <OrderStatusBadge status={selectedOrder.order_status || selectedOrder.status || 'Pending'} />
                  <select
                    value={selectedOrder.order_status || selectedOrder.status || 'Pending'}
                    onChange={(e) =>
                      handleStatusChange(selectedOrder.id, e.target.value as OrderStatus)
                    }
                    className="px-2 py-1 text-xs rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 cursor-pointer"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Preparing">Preparing</option>
                    <option value="Ready">Ready</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* Payment Details */}
              <div>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold block">
                  Payment Method & Status
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <PaymentStatusBadge
                    status={selectedOrder.payment_status}
                    isBankTransfer={isBankTransferOrder(selectedOrder)}
                  />
                  <span className="text-xs text-zinc-500 font-semibold">
                    ({selectedOrder.payment_method || (isBankTransferOrder(selectedOrder) ? 'Bank Transfer' : 'Pay on Delivery')})
                  </span>
                  <button
                    onClick={() =>
                      handlePaymentStatusChange(
                        selectedOrder.id,
                        selectedOrder.payment_status === 'paid' ? 'pending' : 'paid'
                      )
                    }
                    className="px-2.5 py-1 text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 rounded-lg transition-colors ml-1"
                  >
                    Mark as {selectedOrder.payment_status === 'paid' ? 'Pending' : 'Paid / Verified'}
                  </button>
                </div>
              </div>

              {/* Print Receipt button */}
              <button
                type="button"
                onClick={printReceipt}
                className="px-3.5 py-1.5 bg-zinc-900 dark:bg-zinc-700 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ml-auto"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Kitchen Slip</span>
              </button>
            </div>

            {/* Customer, Address, & Timestamps Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/30 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <h4 className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                  <User className="w-4 h-4 text-amber-500" />
                  <span>Customer Info</span>
                </h4>
                <div className="text-xs text-zinc-700 dark:text-zinc-300">
                  <div className="font-bold text-sm">{selectedOrder.customer_name || 'Customer'}</div>
                  {selectedOrder.customer_phone && (
                    <div className="text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-amber-500" />
                      <span>{selectedOrder.customer_phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/30 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <h4 className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-amber-500" />
                  <span>Delivery Address</span>
                </h4>
                <div className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {selectedOrder.delivery_address || 'Store Pickup / Address not provided'}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/30 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <h4 className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-amber-500" />
                  <span>Placed Date & Time</span>
                </h4>
                <div className="text-xs text-zinc-700 dark:text-zinc-300">
                  <div className="font-semibold">
                    {selectedOrder.created_at
                      ? new Date(selectedOrder.created_at).toLocaleDateString(undefined, {
                          weekday: 'short',
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'Today'}
                  </div>
                  <div className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {selectedOrder.created_at
                      ? new Date(selectedOrder.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true,
                        })
                      : 'Recent'}
                  </div>
                </div>
              </div>
            </div>

            {/* Ordered Items Table */}
            <div>
              <h4 className="text-xs font-bold text-zinc-900 dark:text-white mb-2 flex items-center gap-1.5">
                <Utensils className="w-4 h-4 text-amber-500" />
                <span>Order Items Breakdown</span>
              </h4>

              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 dark:bg-zinc-800 text-zinc-400 uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-4">Item</th>
                      <th className="py-2.5 px-4 text-center">Quantity</th>
                      <th className="py-2.5 px-4 text-right">Unit Price</th>
                      <th className="py-2.5 px-4 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {selectedOrder.items && selectedOrder.items.length > 0 ? (
                      selectedOrder.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                          <td className="py-2.5 px-4 font-semibold text-zinc-900 dark:text-white">
                            {item.food_name}
                          </td>
                          <td className="py-2.5 px-4 text-center font-bold">{item.quantity}</td>
                          <td className="py-2.5 px-4 text-right text-zinc-500 dark:text-zinc-400">
                            {formatCurrency(item.unit_price || 0)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-zinc-900 dark:text-white">
                            {formatCurrency(item.subtotal || item.quantity * item.unit_price || 0)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-zinc-900 dark:text-white">
                          Assorted Meal Combo (Standard Order)
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold">1</td>
                        <td className="py-2.5 px-4 text-right text-zinc-500">
                          {formatCurrency(selectedOrder.subtotal || selectedOrder.total || 0)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-zinc-900 dark:text-white">
                          {formatCurrency(selectedOrder.subtotal || selectedOrder.total || 0)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Breakdown in Nigerian Naira */}
            <div className="flex justify-end pt-2">
              <div className="w-full sm:w-80 space-y-2 text-xs bg-zinc-50 dark:bg-zinc-800/40 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800">
                <div className="flex justify-between text-zinc-500 dark:text-zinc-400">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(selectedOrder.subtotal || selectedOrder.total || 0)}</span>
                </div>
                <div className="flex justify-between text-zinc-500 dark:text-zinc-400">
                  <span>Delivery Fee:</span>
                  <span>{formatCurrency(selectedOrder.delivery_fee || 0)}</span>
                </div>
                {Number(selectedOrder.discount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-500">
                    <span>Discount:</span>
                    <span>-{formatCurrency(selectedOrder.discount || 0)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-black text-zinc-900 dark:text-white pt-2 border-t border-zinc-200 dark:border-zinc-700">
                  <span>Total Due:</span>
                  <span className="text-amber-600 dark:text-amber-400">
                    {formatCurrency(selectedOrder.total || 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Order Confirm */}
      <ConfirmModal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        title="Cancel Customer Order?"
        message={`Are you sure you want to cancel Order #${cancelTarget?.order_number}? The customer website and customer profile will immediately receive the cancellation notification.`}
        confirmText="Yes, Cancel Order"
        variant="danger"
        loading={updating}
      />
    </div>
  );
};
