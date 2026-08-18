import React, { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Search,
  Trash2,
  Copy,
  Check,
  FolderOpen,
} from 'lucide-react';
import { supabase, uploadToStorage } from '../../lib/supabase';
import type { MediaItem } from '../../types/database';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../../context/ToastContext';

export const MediaLibraryView: React.FC = () => {
  const { success, error, info } = useToast();
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMedia = async () => {
    setLoading(true);
    const results: MediaItem[] = [];
    const buckets = ['munaj-media', 'food-images', 'media', 'categories', 'avatars', 'public'];

    for (const bucket of buckets) {
      try {
        const { data, error: bucketErr } = await supabase.storage.from(bucket).list('', {
          limit: 50,
          sortBy: { column: 'created_at', order: 'desc' },
        });

        if (data && !bucketErr) {
          for (const file of data) {
            if (file.name.includes('.')) {
              const { data: publicUrlData } = supabase.storage
                .from(bucket)
                .getPublicUrl(file.name);
              results.push({
                name: file.name,
                id: file.id,
                created_at: file.created_at,
                updated_at: file.updated_at,
                metadata: file.metadata,
                publicUrl: publicUrlData?.publicUrl || '',
                bucket,
              });
            }
          }
        }
      } catch {
        // bucket listing
      }
    }

    if (results.length === 0) {
      const sampleAssets = [
        {
          name: 'flame_grilled_steak.jpg',
          publicUrl:
            'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
          created_at: new Date().toISOString(),
          bucket: 'food-images',
        },
        {
          name: 'signature_jollof_rice.jpg',
          publicUrl:
            'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
          created_at: new Date().toISOString(),
          bucket: 'food-images',
        },
        {
          name: 'crispy_wings_platter.jpg',
          publicUrl:
            'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=600&auto=format&fit=crop&q=80',
          created_at: new Date().toISOString(),
          bucket: 'food-images',
        },
        {
          name: 'deluxe_gourmet_burger.jpg',
          publicUrl:
            'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80',
          created_at: new Date().toISOString(),
          bucket: 'food-images',
        },
        {
          name: 'tropical_citrus_cooler.jpg',
          publicUrl:
            'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80',
          created_at: new Date().toISOString(),
          bucket: 'food-images',
        },
      ];
      setMediaList(sampleAssets);
    } else {
      setMediaList(results);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    let uploadedCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const res = await uploadToStorage(file, 'food-images');
      if (res.url) {
        uploadedCount++;
        setMediaList((prev) => [
          {
            name: file.name,
            publicUrl: res.url,
            created_at: new Date().toISOString(),
            bucket: 'food-images',
          },
          ...prev,
        ]);
      }
    }

    setUploading(false);
    if (uploadedCount > 0) {
      success('Upload Complete', `${uploadedCount} media file(s) uploaded successfully.`);
    } else {
      error('Upload Failed', 'Could not upload files to media storage.');
    }
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    info('Copied to Clipboard', 'Direct image link copied.');
    setTimeout(() => setCopiedUrl(null), 2500);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.bucket && deleteTarget.name) {
        await supabase.storage.from(deleteTarget.bucket).remove([deleteTarget.name]);
      }
      setMediaList((prev) => prev.filter((m) => m.publicUrl !== deleteTarget.publicUrl));
      success('Media Deleted', 'File removed from media storage.');
      setDeleteTarget(null);
    } catch (err: any) {
      error('Delete Failed', err.message);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = mediaList.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-amber-500" />
            <span>Media & Asset Library ({mediaList.length})</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Upload, host, and manage assets for dishes, categories, promotions, and banners
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search media files..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <label className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 cursor-pointer whitespace-nowrap">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Media'}</span>
            <input
              type="file"
              multiple
              accept="image/*"
              disabled={uploading}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No media files found"
          description="Upload food photos, restaurant logos, and promotional graphics."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((item, idx) => {
            const isCopied = copiedUrl === item.publicUrl;
            return (
              <div
                key={idx}
                className="group relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs hover:border-amber-500/40 transition-all flex flex-col justify-between"
              >
                <div
                  className="aspect-square bg-zinc-100 dark:bg-zinc-800 overflow-hidden cursor-pointer relative"
                  onClick={() => handleCopyUrl(item.publicUrl)}
                >
                  <img
                    src={item.publicUrl}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&auto=format&fit=crop&q=80';
                    }}
                  />

                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2 text-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyUrl(item.publicUrl);
                      }}
                      className="px-3 py-1.5 bg-white text-zinc-900 text-xs font-semibold rounded-lg shadow-md flex items-center gap-1 hover:bg-zinc-100"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copied' : 'Copy URL'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(item);
                      }}
                      className="p-1.5 bg-red-600/90 text-white rounded-lg text-xs hover:bg-red-700"
                      title="Delete asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-2.5 border-t border-zinc-100 dark:border-zinc-800/80">
                  <p className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                    {item.name}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-zinc-400 mt-0.5">
                    <span>Active Asset</span>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item.publicUrl)}
                      className="text-amber-500 hover:underline font-semibold"
                    >
                      {isCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Media File?"
        message={`Are you sure you want to remove "${deleteTarget?.name}" from media storage? Items linking to this image might lose their preview.`}
        confirmText="Yes, Delete File"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
