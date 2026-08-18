import React, { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon, Link as LinkIcon, Check } from 'lucide-react';
import { uploadToStorage } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';

interface ImageUploaderProps {
  value: string | null;
  onChange: (url: string) => void;
  bucket?: string;
  label?: string;
  helpText?: string;
  aspectRatio?: 'square' | 'wide' | 'auto';
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  value,
  onChange,
  bucket = 'munaj-media',
  label = 'Image',
  helpText = 'Upload a JPG, PNG or WebP image, or paste a URL.',
  aspectRatio = 'square',
}) => {
  const [uploading, setUploading] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { error: toastError, success: toastSuccess } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toastError('Invalid file', 'Please select an image file (PNG, JPG, WebP)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toastError('File too large', 'Max image size is 5MB');
      return;
    }

    setUploading(true);
    try {
      const res = await uploadToStorage(file, bucket);
      if (res.url) {
        onChange(res.url);
        toastSuccess('Image uploaded', 'File uploaded to Supabase Storage successfully');
      } else {
        toastError('Upload failed', res.error || 'Failed to upload image');
      }
    } catch (err: any) {
      toastError('Upload error', err.message || 'Unexpected error during upload');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (urlDraft.trim()) {
      onChange(urlDraft.trim());
      setUrlDraft('');
      setShowUrlInput(false);
    }
  };

  const aspectClass =
    aspectRatio === 'square'
      ? 'aspect-square max-w-[200px]'
      : aspectRatio === 'wide'
      ? 'aspect-video max-w-sm'
      : 'min-h-[160px]';

  return (
    <div className="space-y-2">
      {label && <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">{label}</label>}

      {value ? (
        <div className="relative group inline-block rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/50">
          <img
            src={value}
            alt="Uploaded preview"
            className={`${aspectClass} object-cover rounded-2xl transition-transform group-hover:scale-105 duration-300`}
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80';
            }}
          />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 bg-white/90 hover:bg-white text-zinc-800 rounded-xl text-xs font-medium shadow-md transition-transform active:scale-95"
              title="Replace image"
            >
              <Upload className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="p-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-medium shadow-md transition-transform active:scale-95"
              title="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-amber-500 dark:hover:border-amber-500 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-zinc-50/50 dark:bg-zinc-900/50 hover:bg-amber-500/5 ${aspectClass}`}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-3 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Uploading to Supabase...</span>
            </div>
          ) : (
            <>
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2">
                <ImageIcon className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                Click to upload from device
              </p>
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                PNG, JPG, WebP up to 5MB
              </p>
            </>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex items-center justify-between gap-2 pt-1 text-xs">
        <button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 text-[11px]"
        >
          <LinkIcon className="w-3 h-3" />
          {showUrlInput ? 'Hide URL input' : 'Or enter image URL'}
        </button>
        {helpText && <span className="text-[10px] text-zinc-400">{helpText}</span>}
      </div>

      {showUrlInput && (
        <form onSubmit={handleUrlSubmit} className="flex gap-2 mt-2">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-medium flex items-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            Apply
          </button>
        </form>
      )}
    </div>
  );
};
