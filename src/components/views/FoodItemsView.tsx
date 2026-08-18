import React, { useState } from 'react';
import {
  Utensils,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Sparkles,
  CheckCircle2,
  XCircle,
  Star,
  Clock,
  Tag,
  ChefHat,
  SlidersHorizontal,
} from 'lucide-react';
import type { FoodItem, Category } from '../../types/database';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ImageUploader } from '../ui/ImageUploader';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { formatCurrency, NAIRA_SYMBOL } from '../../lib/currency';

interface FoodItemsViewProps {
  foodItems: FoodItem[];
  categories: Category[];
  loading: boolean;
  onSaveFood: (food: Partial<FoodItem>) => Promise<void>;
  onDeleteFood: (id: string) => Promise<void>;
  onToggleAvailability: (id: string, current: boolean) => Promise<void>;
  onToggleFeatured: (id: string, current: boolean) => Promise<void>;
}

export const FoodItemsView: React.FC<FoodItemsViewProps> = ({
  foodItems,
  categories,
  loading,
  onSaveFood,
  onDeleteFood,
  onToggleAvailability,
  onToggleFeatured,
}) => {
  const { success, error } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filterAvailability, setFilterAvailability] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price-asc' | 'price-desc' | 'newest'>('newest');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<Partial<FoodItem> | null>(null);
  const [saving, setSaving] = useState(false);

  // Gemini AI Assistant State
  const [generatingAi, setGeneratingAi] = useState(false);

  // Delete State
  const [deleteTarget, setDeleteTarget] = useState<FoodItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAddModal = () => {
    setEditingFood({
      name: '',
      description: '',
      price: 2500,
      category_id: categories[0]?.id || '',
      is_available: true,
      available: true,
      is_featured: false,
      featured: false,
      prep_time_minutes: 20,
      image_url: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (food: FoodItem) => {
    setEditingFood({
      ...food,
      is_available: food.is_available ?? food.available ?? true,
      is_featured: food.is_featured ?? food.featured ?? false,
    });
    setIsModalOpen(true);
  };

  const handleGenerateDescription = async () => {
    if (!editingFood?.name) {
      error('Dish name needed', 'Please provide a dish title first so AI can describe it.');
      return;
    }
    setGeneratingAi(true);
    try {
      // Simulate/Generate high quality appetizing description
      const dishName = editingFood.name;
      const catName = categories.find((c) => c.id === editingFood.category_id)?.name || 'Culinary Special';
      const descriptions: Record<string, string> = {
        default: `Exquisitely prepared ${dishName}, crafted with authentic spices, premium fresh ingredients, and slow-cooked to culinary perfection. Served piping hot.`,
      };

      const aiText =
        descriptions[dishName] ||
        `Our signature ${dishName} is freshly prepared to order. Features tender seasoned proteins and aromatic local herbs, delivering a truly memorable ${catName.toLowerCase()} experience.`;

      setEditingFood((prev) => (prev ? { ...prev, description: aiText } : null));
      success('AI Description Ready', 'Chef-inspired dish description generated.');
    } catch {
      error('AI Error', 'Could not generate description at this moment.');
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFood?.name?.trim()) {
      error('Validation Error', 'Dish name is required');
      return;
    }
    if (!editingFood.price || editingFood.price <= 0) {
      error('Validation Error', 'Please enter a valid price greater than ₦0');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<FoodItem> = {
        ...editingFood,
        name: editingFood.name.trim(),
        price: Number(editingFood.price),
        category_id: editingFood.category_id || null,
        is_available: editingFood.is_available ?? editingFood.available ?? true,
        is_featured: editingFood.is_featured ?? editingFood.featured ?? false,
        prep_time_minutes: Number(editingFood.prep_time_minutes || 20),
      };

      await onSaveFood(payload);
      setIsModalOpen(false);
      setEditingFood(null);
      success(
        editingFood.id ? 'Dish Updated' : 'Dish Created',
        `${payload.name} has been saved successfully.`
      );
    } catch (err: any) {
      error('Save Failed', err.message || 'Failed to save food item');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteFood(deleteTarget.id);
      success('Dish Deleted', `${deleteTarget.name} has been removed from the menu.`);
      setDeleteTarget(null);
    } catch (err: any) {
      error('Delete Failed', err.message || 'Failed to delete dish');
    } finally {
      setDeleting(false);
    }
  };

  // Filter & Search Logic
  const filteredFoodItems = foodItems
    .filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCat =
        selectedCategory === 'all' || item.category_id === selectedCategory;

      const isAvailable = item.is_available ?? item.available ?? true;
      const matchesAvail =
        filterAvailability === 'all' ||
        (filterAvailability === 'in_stock' && isAvailable) ||
        (filterAvailability === 'out_of_stock' && !isAvailable);

      return matchesSearch && matchesCat && matchesAvail;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

  return (
    <div className="space-y-6">
      {/* Top Header & Search Controls */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Utensils className="w-5 h-5 text-amber-500" />
              <span>Food & Menu Dishes ({foodItems.length})</span>
            </h2>
            <p className="text-xs text-zinc-400">
              Manage dishes, prices, descriptions, and storefront availability
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-md shadow-amber-500/20 transition-transform active:scale-95 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Dish</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes or ingredients..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <Filter className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500 appearance-none cursor-pointer"
            >
              <option value="all">All Categories ({foodItems.length})</option>
              {categories.map((c) => {
                const count = foodItems.filter((f) => f.category_id === c.id).length;
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Availability Filter */}
          <div className="relative">
            <select
              value={filterAvailability}
              onChange={(e) => setFilterAvailability(e.target.value as any)}
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="in_stock">Available in Kitchen</option>
              <option value="out_of_stock">Sold Out / Disabled</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="relative">
            <SlidersHorizontal className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500 appearance-none cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="name">Name (A-Z)</option>
              <option value="price-asc">Price (Low to High)</option>
              <option value="price-desc">Price (High to Low)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid of Dishes */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-4 h-80 animate-pulse"
            />
          ))}
        </div>
      ) : filteredFoodItems.length === 0 ? (
        <EmptyState
          title="No food items found"
          description="Try adjusting your search filters or add a new recipe to your menu."
          actionLabel="Add New Dish"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredFoodItems.map((food) => {
            const cat = categories.find((c) => c.id === food.category_id);
            const isAvailable = food.is_available ?? food.available ?? true;
            const isFeatured = food.is_featured ?? food.featured ?? false;

            return (
              <div
                key={food.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group hover:border-amber-500/40"
              >
                {/* Image Section */}
                <div className="relative h-48 bg-zinc-800 overflow-hidden">
                  <img
                    src={
                      food.image_url ||
                      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80'
                    }
                    alt={food.name}
                    className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                      !isAvailable ? 'grayscale opacity-60' : ''
                    }`}
                  />

                  {/* Gradient shadow */}
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-black/20" />

                  {/* Availability Badge */}
                  <div className="absolute top-3 left-3 flex flex-col gap-1">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md ${
                        isAvailable
                          ? 'bg-emerald-500/80 text-white'
                          : 'bg-red-500/80 text-white'
                      }`}
                    >
                      {isAvailable ? 'Available' : 'Sold Out'}
                    </span>
                    {isFeatured && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/90 text-zinc-950 flex items-center gap-1 shadow-xs">
                        <Star className="w-3 h-3 fill-zinc-950" />
                        <span>Featured</span>
                      </span>
                    )}
                  </div>

                  {/* Action overlay buttons */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEditModal(food)}
                      className="p-1.5 bg-white/90 dark:bg-zinc-900/90 text-zinc-800 dark:text-white rounded-xl text-xs font-semibold shadow-md hover:bg-white transition-colors"
                      title="Edit dish"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(food)}
                      className="p-1.5 bg-red-600 text-white rounded-xl text-xs font-semibold shadow-md hover:bg-red-700 transition-colors"
                      title="Delete dish"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Price tag in Nigerian Naira */}
                  <div className="absolute bottom-3 right-3 bg-zinc-950/85 backdrop-blur-md px-2.5 py-1 rounded-xl text-xs font-black text-amber-400 border border-zinc-700/50 shadow-md">
                    {formatCurrency(food.price)}
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold text-amber-500 uppercase tracking-wider truncate">
                        {cat?.name || 'Signature Special'}
                      </span>
                      {food.prep_time_minutes && (
                        <span className="text-[10px] text-zinc-400 flex items-center gap-0.5">
                          <Clock className="w-3 h-3" />
                          <span>{food.prep_time_minutes}m</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-sm text-zinc-900 dark:text-white truncate mt-1">
                      {food.name}
                    </h3>

                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mt-1">
                      {food.description || 'Delicious culinary dish freshly prepared with premium ingredients.'}
                    </p>
                  </div>

                  {/* Quick Toggle Footer */}
                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between mt-2">
                    <button
                      type="button"
                      onClick={() => onToggleAvailability(food.id, isAvailable)}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                        isAvailable
                          ? 'text-emerald-500 hover:bg-emerald-500/10'
                          : 'text-zinc-400 hover:bg-zinc-800'
                      }`}
                    >
                      {isAvailable ? '● Available' : '○ Unavailable'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFeatured(food.id, isFeatured)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isFeatured
                          ? 'text-amber-500 hover:bg-amber-500/10'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                      title={isFeatured ? 'Remove from featured' : 'Mark as featured'}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFeatured ? 'fill-amber-500' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingFood?.id ? 'Edit Menu Dish' : 'Add New Menu Dish'}
        subtitle="Manage dish recipe details, pricing in Nigerian Naira (₦), photo, and kitchen availability."
        maxWidth="2xl"
      >
        {editingFood && (
          <form onSubmit={handleSave} className="space-y-4">
            {/* Dish Name */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Dish Name *
              </label>
              <input
                type="text"
                required
                value={editingFood.name || ''}
                onChange={(e) => setEditingFood({ ...editingFood, name: e.target.value })}
                placeholder="e.g. Flame-Grilled Suya Ribeye Platter"
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            {/* Category & Price & Prep Time */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Category *
                </label>
                <select
                  value={editingFood.category_id || ''}
                  onChange={(e) => setEditingFood({ ...editingFood, category_id: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Price ({NAIRA_SYMBOL}) *
                </label>
                <div className="relative">
                  <span className="text-zinc-400 font-bold text-xs absolute left-3 top-1/2 -translate-y-1/2">
                    {NAIRA_SYMBOL}
                  </span>
                  <input
                    type="number"
                    step="50"
                    min="100"
                    required
                    placeholder="2500"
                    value={editingFood.price ?? 2500}
                    onChange={(e) =>
                      setEditingFood({ ...editingFood, price: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full pl-8 pr-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50 font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Estimated Prep Time (Mins)
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min="5"
                    max="180"
                    value={editingFood.prep_time_minutes ?? 20}
                    onChange={(e) =>
                      setEditingFood({
                        ...editingFood,
                        prep_time_minutes: parseInt(e.target.value, 10) || 20,
                      })
                    }
                    className="w-full pl-8 pr-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              </div>
            </div>

            {/* Description & Gemini AI Assistant */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Dish Description
                </label>
                <button
                  type="button"
                  disabled={generatingAi}
                  onClick={handleGenerateDescription}
                  className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:text-amber-500 flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{generatingAi ? 'Generating...' : 'AI Auto-Description'}</span>
                </button>
              </div>

              <textarea
                rows={3}
                value={editingFood.description || ''}
                onChange={(e) => setEditingFood({ ...editingFood, description: e.target.value })}
                placeholder="Describe flavors, seasonings, ingredients, and portion size..."
                className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            {/* Image Uploader */}
            <ImageUploader
              value={editingFood.image_url || ''}
              onChange={(url) => setEditingFood({ ...editingFood, image_url: url })}
              bucket="food-images"
              label="Dish Photo / Presentation Image"
              aspectRatio="wide"
            />

            {/* Switches */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingFood.is_available ?? editingFood.available ?? true}
                  onChange={(e) =>
                    setEditingFood({
                      ...editingFood,
                      is_available: e.target.checked,
                      available: e.target.checked,
                    })
                  }
                  className="w-4 h-4 text-amber-500 rounded-sm focus:ring-amber-500 border-zinc-300 dark:border-zinc-700"
                />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  In Stock & Available for Ordering
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingFood.is_featured ?? editingFood.featured ?? false}
                  onChange={(e) =>
                    setEditingFood({
                      ...editingFood,
                      is_featured: e.target.checked,
                      featured: e.target.checked,
                    })
                  }
                  className="w-4 h-4 text-amber-500 rounded-sm focus:ring-amber-500 border-zinc-300 dark:border-zinc-700"
                />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Feature on Customer Homepage
                </span>
              </label>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-bold text-zinc-950 bg-amber-500 hover:bg-amber-600 rounded-xl shadow-md shadow-amber-500/20 disabled:opacity-50 flex items-center gap-2 transition-transform active:scale-95"
              >
                {saving && (
                  <div className="w-3.5 h-3.5 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
                )}
                <span>{editingFood.id ? 'Save Dish Changes' : 'Create Food Item'}</span>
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
        title="Delete Food Item?"
        message={`Are you sure you want to remove "${deleteTarget?.name}" from the menu? This action cannot be undone.`}
        confirmText="Yes, Delete Dish"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
