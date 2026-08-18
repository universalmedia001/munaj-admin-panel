import React, { useState } from 'react';
import { Star, Plus, Search, Edit2, Trash2, Eye, EyeOff, User } from 'lucide-react';
import type { Testimonial } from '../../types/database';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ImageUploader } from '../ui/ImageUploader';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../../context/ToastContext';

interface TestimonialsViewProps {
  testimonials: Testimonial[];
  loading: boolean;
  onSaveTestimonial: (item: Partial<Testimonial>) => Promise<void>;
  onDeleteTestimonial: (id: string) => Promise<void>;
  onTogglePublish: (id: string, current: boolean) => Promise<void>;
}

export const TestimonialsView: React.FC<TestimonialsViewProps> = ({
  testimonials,
  loading,
  onSaveTestimonial,
  onDeleteTestimonial,
  onTogglePublish,
}) => {
  const { success, error } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<Testimonial> | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditingItem({
      customer_name: '',
      message: '',
      rating: 5,
      image_url: '',
      published: true,
    });
    setIsModalOpen(true);
  };

  const openEdit = (item: Testimonial) => {
    setEditingItem({ ...item });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem?.customer_name?.trim() || !editingItem.message?.trim()) {
      error('Fields required', 'Customer name and testimonial review are required');
      return;
    }

    setSaving(true);
    try {
      await onSaveTestimonial(editingItem);
      setIsModalOpen(false);
      setEditingItem(null);
      success(
        editingItem.id ? 'Testimonial Updated' : 'Testimonial Created',
        'Customer review showcase updated.'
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
      await onDeleteTestimonial(deleteTarget.id);
      success('Testimonial Deleted', 'Review removed from customer website.');
      setDeleteTarget(null);
    } catch (err: any) {
      error('Delete Failed', err.message);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = testimonials.filter(
    (t) =>
      t.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.message.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500" />
            <span>Customer Testimonials ({testimonials.length})</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Showcase authentic customer ratings, food reviews, and dining experiences
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reviews..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            onClick={openAdd}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Testimonial</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No testimonials found"
          description="Highlight rave reviews from happy diners on your website homepage."
          actionText="Add Testimonial"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs hover:border-amber-500/40 transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < (item.rating || 5)
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-zinc-600'
                        }`}
                      />
                    ))}
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.published
                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                        : 'bg-zinc-500/10 text-zinc-400'
                    }`}
                  >
                    {item.published ? 'Published' : 'Hidden'}
                  </span>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed italic line-clamp-4">
                  "{item.message}"
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={
                      item.image_url ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'
                    }
                    alt={item.customer_name}
                    className="w-8 h-8 rounded-full object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80';
                    }}
                  />
                  <div className="truncate">
                    <h4 className="font-bold text-xs text-zinc-900 dark:text-white truncate">
                      {item.customer_name}
                    </h4>
                    <span className="text-[10px] text-zinc-400">Verified Customer</span>
                  </div>
                </div>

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

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem?.id ? 'Edit Testimonial' : 'Add Customer Testimonial'}
        subtitle="Testimonials provide social proof on the restaurant home screen."
        maxWidth="md"
      >
        {editingItem && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={editingItem.customer_name || ''}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, customer_name: e.target.value })
                }
                placeholder="e.g. Sarah Jenkins"
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Star Rating (1 - 5)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setEditingItem({ ...editingItem, rating: star })}
                    className="p-1 text-amber-500 hover:scale-110 transition-transform"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= (editingItem.rating || 5)
                          ? 'fill-amber-500 text-amber-500'
                          : 'text-zinc-400'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Customer Review *
              </label>
              <textarea
                rows={3}
                required
                value={editingItem.message || ''}
                onChange={(e) => setEditingItem({ ...editingItem, message: e.target.value })}
                placeholder="e.g. Best food delivery in the city! The spices were aromatic and everything arrived smoking hot."
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <ImageUploader
              value={editingItem.image_url || ''}
              onChange={(url) => setEditingItem({ ...editingItem, image_url: url })}
              bucket="avatars"
              label="Customer Photo / Avatar"
              aspectRatio="square"
            />

            <div className="pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingItem.published ?? true}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, published: e.target.checked })
                  }
                  className="w-4 h-4 text-amber-500 rounded-sm focus:ring-amber-500 border-zinc-300 dark:border-zinc-700"
                />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Publish review on storefront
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
                <span>{editingItem.id ? 'Save Testimonial' : 'Add Testimonial'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Testimonial?"
        message={`Are you sure you want to delete the testimonial from "${deleteTarget?.customer_name}"?`}
        confirmText="Yes, Delete"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
