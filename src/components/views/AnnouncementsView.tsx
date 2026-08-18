import React, { useState } from 'react';
import { Megaphone, Plus, Search, Edit2, Trash2, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import type { Announcement } from '../../types/database';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ImageUploader } from '../ui/ImageUploader';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../../context/ToastContext';

interface AnnouncementsViewProps {
  announcements: Announcement[];
  loading: boolean;
  onSaveAnnouncement: (item: Partial<Announcement>) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onTogglePublish: (id: string, current: boolean) => Promise<void>;
}

export const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({
  announcements,
  loading,
  onSaveAnnouncement,
  onDeleteAnnouncement,
  onTogglePublish,
}) => {
  const { success, error } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<Announcement> | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditingItem({
      title: '',
      message: '',
      image_url: '',
      published: true,
    });
    setIsModalOpen(true);
  };

  const openEdit = (item: Announcement) => {
    setEditingItem({ ...item });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem?.title?.trim()) {
      error('Title required', 'Please provide an announcement title');
      return;
    }

    setSaving(true);
    try {
      await onSaveAnnouncement(editingItem);
      setIsModalOpen(false);
      setEditingItem(null);
      success(
        editingItem.id ? 'Announcement Updated' : 'Announcement Created',
        'Customer storefront banner will update accordingly.'
      );
    } catch (err: any) {
      error('Save Failed', err.message || 'Error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteAnnouncement(deleteTarget.id);
      success('Announcement Removed', 'The broadcast announcement was deleted.');
      setDeleteTarget(null);
    } catch (err: any) {
      error('Delete Failed', err.message);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = announcements.filter(
    (a) =>
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.message.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-amber-500" />
            <span>Storefront Announcements ({announcements.length})</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Publish special notices, holiday hours, and news banners on the customer website
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search announcements..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            onClick={openAdd}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Announcement</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements found"
          description="Broadcast important restaurant news or seasonal menus to website visitors."
          actionText="Create Announcement"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs hover:border-amber-500/40 transition-all flex flex-col justify-between"
            >
              <div>
                {item.image_url && (
                  <div className="relative aspect-16/9 overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        item.published
                          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          : 'bg-zinc-500/10 text-zinc-400'
                      }`}
                    >
                      {item.published ? 'Published Live' : 'Draft / Hidden'}
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-zinc-900 dark:text-white mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-3">
                    {item.message}
                  </p>
                </div>
              </div>

              <div className="p-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onTogglePublish(item.id, item.published)}
                  className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-amber-500 flex items-center gap-1.5"
                >
                  {item.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{item.published ? 'Unpublish' : 'Publish'}</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(item)}
                    className="p-1.5 text-zinc-400 hover:text-amber-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem?.id ? 'Edit Announcement' : 'Create Storefront Announcement'}
        subtitle="Published announcements are displayed prominently on the customer website."
        maxWidth="lg"
      >
        {editingItem && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Headline Title *
              </label>
              <input
                type="text"
                required
                value={editingItem.title || ''}
                onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                placeholder="e.g. Special Weekend Grill Festival & Complimentary Delivery"
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Announcement Message *
              </label>
              <textarea
                rows={4}
                required
                value={editingItem.message || ''}
                onChange={(e) => setEditingItem({ ...editingItem, message: e.target.value })}
                placeholder="Details of the announcement..."
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <ImageUploader
              value={editingItem.image_url || ''}
              onChange={(url) => setEditingItem({ ...editingItem, image_url: url })}
              bucket="munaj-media"
              label="Banner Image (Optional)"
              aspectRatio="wide"
            />

            <div className="pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingItem.published ?? true}
                  onChange={(e) => setEditingItem({ ...editingItem, published: e.target.checked })}
                  className="w-4 h-4 text-amber-500 rounded-sm focus:ring-amber-500 border-zinc-300 dark:border-zinc-700"
                />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Publish immediately to customer website
                </span>
              </label>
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
                disabled={saving}
                className="px-5 py-2 text-xs font-bold text-zinc-950 bg-amber-500 hover:bg-amber-600 rounded-xl shadow-md shadow-amber-500/20 disabled:opacity-50 flex items-center gap-2"
              >
                {saving && (
                  <div className="w-3.5 h-3.5 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
                )}
                <span>{editingItem.id ? 'Save Changes' : 'Publish Announcement'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Announcement?"
        message={`Are you sure you want to remove the announcement "${deleteTarget?.title}"?`}
        confirmText="Yes, Delete"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
