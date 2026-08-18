import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Utensils,
} from 'lucide-react';
import type { Category, FoodItem } from '../../types/database';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ImageUploader } from '../ui/ImageUploader';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../../context/ToastContext';

interface CategoriesViewProps {
  categories: Category[];
  foodItems: FoodItem[];
  loading: boolean;
  onSaveCategory: (category: Partial<Category>) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onToggleActive: (id: string, current: boolean) => Promise<void>;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  categories,
  foodItems,
  loading,
  onSaveCategory,
  onDeleteCategory,
  onToggleActive,
}) => {
  const { success, error } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAddModal = () => {
    setEditingCategory({
      name: '',
      description: '',
      image_url: '',
      is_active: true,
      display_order: 0,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCategory({
      ...cat,
      is_active: cat.is_active ?? cat.active ?? true,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory?.name?.trim()) {
      error('Name required', 'Please enter a category name');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<Category> = {
        ...editingCategory,
        name: editingCategory.name.trim(),
        description: editingCategory.description || '',
        image_url: editingCategory.image_url || '',
        is_active: editingCategory.is_active ?? editingCategory.active ?? true,
        display_order: editingCategory.display_order ?? 0,
      };

      await onSaveCategory(payload);
      setIsModalOpen(false);
      setEditingCategory(null);
      success(
        editingCategory.id ? 'Category Updated' : 'Category Created',
        'Customer storefront menu updated automatically.'
      );
    } catch (err: any) {
      error('Failed to save', err.message || 'Error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteCategory(deleteTarget.id);
      success('Category Deleted', `${deleteTarget.name} has been removed.`);
      setDeleteTarget(null);
    } catch (err: any) {
      error('Delete Failed', err.message || 'Could not delete category');
    } finally {
      setDeleting(false);
    }
  };

  const filteredCategories = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-500" />
            <span>Menu Categories ({categories.length})</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Organize dishes into customer-facing menu sections and tabs
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search categories..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 transition-transform active:scale-95 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Grid of Categories */}
      {filteredCategories.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No categories found"
          description="Create categories like Appetizers, Main Entrees, Grills, Beverages, Desserts."
          actionText="Create Category"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredCategories.map((cat) => {
            const count = foodItems.filter((f) => f.category_id === cat.id).length;
            const isActive = cat.is_active ?? cat.active ?? true;

            return (
              <div
                key={cat.id}
                className="group bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs hover:border-amber-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-16/9 bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <img
                      src={
                        cat.image_url ||
                        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&auto=format&fit=crop&q=80'
                      }
                      alt={cat.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&auto=format&fit=crop&q=80';
                      }}
                    />
                    <div className="absolute top-3 left-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md ${
                          isActive
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-zinc-900/80 text-zinc-400'
                        }`}
                      >
                        {isActive ? 'Published' : 'Hidden'}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEditModal(cat)}
                        className="p-1.5 bg-white/90 dark:bg-zinc-900/90 text-zinc-800 dark:text-white rounded-xl text-xs font-semibold shadow-md hover:bg-white"
                        title="Edit category"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(cat)}
                        className="p-1.5 bg-red-600 text-white rounded-xl text-xs font-semibold shadow-md hover:bg-red-700"
                        title="Delete category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-zinc-400 line-clamp-2 mt-1 leading-relaxed">
                      {cat.description || 'Category menu section for food ordering.'}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0 flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800/80 mt-2">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                    <Utensils className="w-3.5 h-3.5 text-amber-500" />
                    <span>{count} dishes</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleActive(cat.id, isActive)}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-colors ${
                      isActive
                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                        : 'bg-zinc-700/30 text-zinc-400'
                    }`}
                  >
                    {isActive ? 'Active' : 'Disabled'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Category Edit / Add Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory?.id ? 'Edit Category' : 'Create Menu Category'}
        subtitle="Categories group dishes on the customer home & order screens."
        maxWidth="lg"
      >
        {editingCategory && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Category Title *
              </label>
              <input
                type="text"
                required
                value={editingCategory.name || ''}
                onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                placeholder="e.g. Signature Grills & Steaks"
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Short Description
              </label>
              <textarea
                rows={2}
                value={editingCategory.description || ''}
                onChange={(e) =>
                  setEditingCategory({ ...editingCategory, description: e.target.value })
                }
                placeholder="Brief summary of foods under this category..."
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <ImageUploader
              value={editingCategory.image_url || ''}
              onChange={(url) => setEditingCategory({ ...editingCategory, image_url: url })}
              bucket="categories"
              label="Category Banner Image"
              aspectRatio="wide"
            />

            <div className="pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCategory.is_active ?? editingCategory.active ?? true}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      is_active: e.target.checked,
                      active: e.target.checked,
                    })
                  }
                  className="w-4 h-4 text-amber-500 rounded-sm focus:ring-amber-500 border-zinc-300 dark:border-zinc-700"
                />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Visible and published on storefront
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
                <span>{editingCategory.id ? 'Save Category' : 'Create Category'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Category?"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Food items assigned to this category will become uncategorized.`}
        confirmText="Yes, Delete Category"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
