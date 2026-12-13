'use client';

import React, { useId, useRef, useState } from 'react';
import { ImagePlus, Loader2, UploadCloud, X } from 'lucide-react';
import { adminApi, isApiError, safeImageUrl } from '@/lib/api';
import type { UploadFolder } from '@/lib/types';
import { SafeImage } from '@/components/ui';
import { ROW_ACTION_BTN_CLASS } from './AdminPrimitives';
import { formatBytes, validateImageFile } from './validation';

export interface ImageUploadDropzoneProps {
  folder: UploadFolder;
  value: string;
  onUploaded: (url: string) => void;
  onClear?: () => void;
  onAuthExpired?: () => void;
  disabled?: boolean;
  label?: string;
}

export function ImageUploadDropzone({
  folder,
  value,
  onUploaded,
  onClear,
  onAuthExpired,
  disabled = false,
  label = 'Upload Image Asset',
}: ImageUploadDropzoneProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lastMeta, setLastMeta] = useState<{ name: string; size: number } | null>(null);

  const previewUrl = safeImageUrl(value);

  const processFile = async (file: File) => {
    if (disabled || uploading) return;
    setUploadError(null);

    const validationErr = validateImageFile(file);
    if (validationErr) {
      setUploadError(validationErr);
      return;
    }

    setUploading(true);
    try {
      const res = await adminApi.uploadImage(file, folder);
      const safe = safeImageUrl(res.url);
      if (!safe) {
        setUploadError('Uploaded asset URL failed safety validation.');
        return;
      }
      setLastMeta({ name: file.name, size: res.size });
      onUploaded(safe);
    } catch (err) {
      if (isApiError(err)) {
        if (err.status === 401) {
          onAuthExpired?.();
          return;
        }
        setUploadError(err.message);
      } else {
        setUploadError('Unable to upload image. Please check the file and try again.');
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (disabled || uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-body"
        >
          {label}
        </label>
        <span className="font-mono text-[10px] tracking-[0.04em] text-muted">
          PNG, JPEG, WebP, GIF · Max 5 MB
        </span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !uploading) setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDrop={handleDrop}
        className={`relative rounded-2xl border border-dashed p-4 transition-[border-color,background-color,box-shadow] duration-200 ${
          dragging
            ? 'border-primary bg-primary/[0.08] ring-[3px] ring-primary/20'
            : 'border-line bg-recessed/65 hover:border-primary/45 hover:bg-recessed/90'
        } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          disabled={disabled || uploading}
          className="sr-only"
        />

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="w-20 h-20 rounded-2xl border border-line bg-surface-raised/90 specular-rim shadow-card overflow-hidden shrink-0 flex items-center justify-center">
            <SafeImage
              src={previewUrl}
              alt="Uploaded asset preview"
              className="w-full h-full object-cover"
              fallback={<ImagePlus className="w-5 h-5 text-muted" aria-hidden="true" />}
            />
          </div>

          <div className="flex-1 min-w-0 text-center sm:text-left">
            {uploading ? (
              <div className="flex items-center justify-center sm:justify-start gap-2 text-sm font-medium text-primary dark:text-secondary">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Verifying &amp; uploading to storage…</span>
              </div>
            ) : (
              <>
                <p className="text-sm font-medium text-ink">
                  Drop an image here, or{' '}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled || uploading}
                    className="text-primary dark:text-secondary font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 rounded"
                  >
                    browse files
                  </button>
                </p>
                <p className="text-xs text-body mt-1 leading-relaxed">
                  {lastMeta
                    ? `Uploaded ${lastMeta.name} (${formatBytes(lastMeta.size)})`
                    : 'Magic-byte verified on Rust API. SVG and scripts are blocked.'}
                </p>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || uploading}
              className={ROW_ACTION_BTN_CLASS}
            >
              <UploadCloud className="w-3.5 h-3.5 text-primary dark:text-secondary" aria-hidden="true" />
              <span>{previewUrl ? 'Replace' : 'Upload'}</span>
            </button>

            {previewUrl && onClear && (
              <button
                type="button"
                onClick={() => {
                  setLastMeta(null);
                  setUploadError(null);
                  onClear();
                }}
                disabled={disabled || uploading}
                aria-label="Clear image URL"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface-raised/80 text-muted hover:text-danger hover:border-danger/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/60"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {uploadError && (
        <p role="alert" className="text-xs font-medium text-danger">
          {uploadError}
        </p>
      )}
    </div>
  );
}
