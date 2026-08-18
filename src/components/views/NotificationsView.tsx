import React, { useState } from 'react';
import {
  Bell,
  Send,
  Trash2,
  Users,
  Search,
  CheckCircle2,
  Megaphone,
  ShoppingBag,
  LifeBuoy,
  Info,
} from 'lucide-react';
import type { NotificationItem, Profile } from '../../types/database';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../../context/ToastContext';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  customers: Profile[];
  loading: boolean;
  onSendNotification: (data: {
    userId: string | null;
    title: string;
    message: string;
    type: string;
  }) => Promise<void>;
  onDeleteNotification: (id: string) => Promise<void>;
  onMarkRead: (id: string) => Promise<void>;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  customers,
  loading,
  onSendNotification,
  onDeleteNotification,
  onMarkRead,
}) => {
  const { success, error } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [targetUser, setTargetUser] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [notifType, setNotifType] = useState('system');
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<NotificationItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      error('Fields required', 'Please provide a title and notification message');
      return;
    }

    setSending(true);
    try {
      await onSendNotification({
        userId: targetUser === 'all' ? null : targetUser,
        title,
        message,
        type: notifType,
      });

      setIsModalOpen(false);
      setTitle('');
      setMessage('');
      setTargetUser('all');
      success(
        'Notification Dispatched',
        targetUser === 'all'
          ? 'Broadcasted to all active MUNAJ diners.'
          : 'Direct alert sent to customer.'
      );
    } catch (err: any) {
      error('Failed to send', err.message);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteNotification(deleteTarget.id);
      success('Notification Deleted', 'Removed from notification log.');
      setDeleteTarget(null);
    } catch (err: any) {
      error('Delete Failed', err.message);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = notifications.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.message.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'order':
        return <ShoppingBag className="w-4 h-4 text-amber-500" />;
      case 'support':
        return <LifeBuoy className="w-4 h-4 text-sky-500" />;
      case 'promotion':
        return <Megaphone className="w-4 h-4 text-purple-500" />;
      default:
        return <Bell className="w-4 h-4 text-emerald-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-500" />
            <span>Customer Notifications & Alerts ({notifications.length})</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Dispatch broadcast announcements or personal order status notifications to users
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notifications..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>Send Alert</span>
          </button>
        </div>
      </div>

      {/* Notifications Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications recorded"
          description="Send an announcement or trigger test alerts for orders."
          actionText="Send Notification"
          onAction={() => setIsModalOpen(true)}
        />
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4 font-semibold">Type</th>
                  <th className="py-3.5 px-4 font-semibold">Title & Details</th>
                  <th className="py-3.5 px-4 font-semibold">Recipient</th>
                  <th className="py-3.5 px-4 font-semibold">Dispatched Date</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                {filtered.map((n) => {
                  const targetCust = customers.find((c) => c.id === n.user_id);
                  return (
                    <tr
                      key={n.id}
                      className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                          {getTypeIcon(n.type)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-zinc-900 dark:text-white">{n.title}</div>
                        <div className="text-zinc-500 dark:text-zinc-400 text-[11px] max-w-md line-clamp-1 mt-0.5">
                          {n.message}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {n.user_id ? (
                          <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                            {targetCust?.full_name || 'Individual Customer'}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                            Broadcast (All Users)
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-zinc-400 text-[11px]">
                        {new Date(n.created_at).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}{' '}
                        {new Date(n.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            n.read
                              ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400'
                              : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          }`}
                        >
                          {n.read ? 'Read' : 'Delivered'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(n)}
                          className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Compose Notification Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Compose & Send Notification"
        subtitle="Notifications are delivered instantaneously to customer web app sessions."
        maxWidth="lg"
      >
        <form onSubmit={handleSend} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Target Recipient *
            </label>
            <select
              value={targetUser}
              onChange={(e) => setTargetUser(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
            >
              <option value="all">📢 Broadcast to All Customers</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  👤 {c.full_name || 'Customer'} ({c.email || c.id.slice(0, 8)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Notification Type
              </label>
              <select
                value={notifType}
                onChange={(e) => setNotifType(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
              >
                <option value="system">🔔 System Announcement</option>
                <option value="order">📦 Order Update</option>
                <option value="promotion">🎁 Promo Discount</option>
                <option value="support">💬 Support Message</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Notification Headline *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Flash Deal: 20% Off Lunch Orders!"
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Message Content *
            </label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the message text that will appear in the customer's notification tray..."
              className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="px-5 py-2 text-xs font-bold text-zinc-950 bg-amber-500 hover:bg-amber-600 rounded-xl shadow-md shadow-amber-500/20 disabled:opacity-50 flex items-center gap-2"
            >
              {sending && (
                <div className="w-3.5 h-3.5 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
              )}
              <span>Send Notification</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Notification Entry?"
        message={`Delete notification "${deleteTarget?.title}"?`}
        confirmText="Yes, Delete"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
