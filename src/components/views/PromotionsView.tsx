import React, { useState } from 'react';
import { Tag, Plus, Search, Edit2, Trash2, Calendar, Percent, Sparkles } from 'lucide-react';
import type { Promotion } from '../../types/database';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ImageUploader } from '../ui/ImageUploader';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../../context/ToastContext';

interface PromotionsViewProps {
  promotions: Promotion[];
  loading: boolean;
  onSavePromotion: (promo: Partial<Promotion>) => Promise<void>;
  onDeletePromotion: (id: string) => Promise<void>;
  onToggleActive: (id: string, current: boolean) => Promise<void>;
}

export const PromotionsView: React.FC<PromotionsViewProps> = ({
  promotions,
  loading,
  onSavePromotion,
  onDeletePromotion,
  onToggleActive,
}) => {
  const { success, error } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Partial<Promotion> | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Promotion | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    const today = new Date().toISOString().split('T')[0];
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
    setEditingPromo({
      title: '',
      description: '',
      image_url: '',
      discount: 15,
      active: true,
      start_date: today,
      end_date: nextMonth,
    });
    setIsModalOpen(true);
  };

  const openEdit = (promo: Promotion) => {
    setEditingPromo({ ...promo });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPromo?.title?.trim()) {
      error('Title required', 'Please enter a promotion title');
      return;
    }

    setSaving(true);
    try {
      await onSavePromotion(editingPromo);
      setIsModalOpen(false);
      setEditingPromo(null);
      success(
        editingPromo.id ? 'Promotion Updated' : 'Promotion Created',
        'Discount campaign synced with the customer storefront.'
      );
    } catch (err: any) {
      error('Save Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeletePromotion(deleteTarget.id);
      success('Promotion Removed', `Discount deal was removed.`);
      setDeleteTarget(null);
    } catch (err: any) {
      error('Delete Failed', err.message);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = promotions.filter(
    (p) =>
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Tag className="w-5 h-5 text-amber-500" />
            <span>Promotions & Discount Deals ({promotions.length})</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Configure seasonal discount codes, flash sales, and special offers for diners
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search promotions..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            onClick={openAdd}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create Promo</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No promotions active"
          description="Create discount campaigns to drive higher order volumes and repeat customers."
          actionText="Create Promotion"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((promo) => (
            <div
              key={promo.id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs hover:border-amber-500/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-16/9 bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <img
                    src={
                      promo.image_url ||
                      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&auto=format&fit=crop&q=80'
                    }
                    alt={promo.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-500 text-zinc-950 shadow-md">
                      {promo.discount}% OFF
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md ${
                        promo.active
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-zinc-900/80 text-zinc-400'
                      }`}
                    >
                      {promo.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="font-bold text-sm text-zinc-900 dark:text-white">{promo.title}</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed line-clamp-2">
                    {promo.description || 'Exclusive dining discount for MUNAJ customers.'}
                  </p>

                  <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Valid: {new Date(promo.start_date).toLocaleDateString()} -{' '}
                      {new Date(promo.end_date).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onToggleActive(promo.id, promo.active)}
                  className={`text-[11px] font-bold px-3 py-1 rounded-full transition-colors ${
                    promo.active
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : 'bg-zinc-700/30 text-zinc-400'
                  }`}
                >
                  {promo.active ? 'Enabled' : 'Disabled'}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(promo)}
                    className="p-1.5 text-zinc-400 hover:text-amber-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(promo)}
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

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingPromo?.id ? 'Edit Promotion' : 'Create Promotion Campaign'}
        subtitle="Active promotions will be highlighted for customers during ordering."
        maxWidth="lg"
      >
        {editingPromo && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Campaign Title *
              </label>
              <input
                type="text"
                required
                value={editingPromo.title || ''}
                onChange={(e) => setEditingPromo({ ...editingPromo, title: e.target.value })}
                placeholder="e.g. Weekend Feast Discount — 20% Off All Orders"
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Discount Percentage (%)
                </label>
                <div className="relative">
                  <Percent className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={editingPromo.discount ?? 15}
                    onChange={(e) =>
                      setEditingPromo({
                        ...editingPromo,
                        discount: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full pl-9 pr-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Status
                </label>
                <select
                  value={editingPromo.active ? 'true' : 'false'}
                  onChange={(e) =>
                    setEditingPromo({ ...editingPromo, active: e.target.value === 'true' })
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
                >
                  <option value="true">Active (Live)</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  value={editingPromo.start_date ? editingPromo.start_date.split('T')[0] : ''}
                  onChange={(e) =>
                    setEditingPromo({ ...editingPromo, start_date: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  required
                  value={editingPromo.end_date ? editingPromo.end_date.split('T')[0] : ''}
                  onChange={(e) => setEditingPromo({ ...editingPromo, end_date: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white"
                />
              </div>
            </div>

            <ImageUploader
              value={editingPromo.image_url || ''}
              onChange={(url) => setEditingPromo({ ...editingPromo, image_url: url })}
              bucket="munaj-media"
              label="Promo Banner Image"
              aspectRatio="wide"
            />

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Description & Terms
              </label>
              <textarea
                rows={2}
                value={editingPromo.description || ''}
                onChange={(e) => setEditingPromo({ ...editingPromo, description: e.target.value })}
                placeholder="Apply code or automatic discount at checkout..."
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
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
                disabled={saving}
                className="px-5 py-2 text-xs font-bold text-zinc-950 bg-amber-500 hover:bg-amber-600 rounded-xl shadow-md shadow-amber-500/20 disabled:opacity-50 flex items-center gap-2"
              >
                {saving && (
                  <div className="w-3.5 h-3.5 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
                )}
                <span>{editingPromo.id ? 'Save Promotion' : 'Launch Promotion'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Promotion?"
        message={`Are you sure you want to remove the promotion "${deleteTarget?.title}"?`}
        confirmText="Yes, Delete"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
