'use client';

import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  ExternalLink,
  Images,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { GalleryItem, GalleryItemInput } from '@/lib/types';
import {
  EmptyState,
  MagneticButton,
  SafeImage,
  SafeLink,
  SpotlightCard,
} from '@/components/ui';
import { AdminDrawer } from './AdminDrawer';
import { AdminGridSkeleton } from './AdminSkeleton';
import {
  AdminErrorBanner,
  AdminSearchInput,
  AdminSegmentedControl,
  DANGER_BTN_CLASS,
  FormField,
  handleAdminApiError,
  INPUT_CLASS,
  INPUT_ERROR_CLASS,
  PRIMARY_BTN_CLASS,
  ROW_ACTION_BTN_CLASS,
  SECONDARY_BTN_CLASS,
  type SegmentedOption,
} from './AdminPrimitives';
import { useConfirm } from './ConfirmDialog';
import { ImageUploadDropzone } from './ImageUploadDropzone';
import { useToast } from './ToastProvider';
import {
  formatShortDate,
  sanitizeHttpUrl,
  stripMultiline,
  stripSingleLine,
  validateGalleryForm,
  type FieldErrors,
  type GalleryFormValues,
} from './validation';

export interface GalleryPanelProps {
  refreshKey: number;
  openCreateSignal: boolean;
  onCreateSignalConsumed: () => void;
  onAuthExpired: () => void;
  onCountChange?: (count: number) => void;
}

const PRESET_CATEGORIES = ['events', 'research', 'zanqir', 'campus', 'architecture'] as const;

const EMPTY_FORM: GalleryFormValues = {
  title: '',
  category: 'events',
  description: '',
  image_url: '',
};

export function GalleryPanel({
  refreshKey,
  openCreateSignal,
  onCreateSignalConsumed,
  onAuthExpired,
  onCountChange,
}: GalleryPanelProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const formId = useId();

  const [rows, setRows] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<GalleryItem | null>(null);
  const [form, setForm] = useState<GalleryFormValues>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listGallery();
      setRows(data);
      onCountChange?.(data.length);
    } catch (err) {
      const msg = handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Failed to load media gallery',
        fallbackMessage: 'Unable to retrieve gallery artifacts from the API.',
      });
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [onAuthExpired, onCountChange, toast]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const openCreateDrawer = useCallback(() => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setDrawerOpen(true);
  }, []);

  useEffect(() => {
    if (openCreateSignal) {
      openCreateDrawer();
      onCreateSignalConsumed();
    }
  }, [openCreateSignal, openCreateDrawer, onCreateSignalConsumed]);

  const openEditDrawer = (item: GalleryItem) => {
    setEditing(item);
    setForm({
      title: item.title ?? '',
      category: item.category ?? 'general',
      description: item.description ?? '',
      image_url: item.image_url ?? '',
    });
    setFieldErrors({});
    setDrawerOpen(true);
  };

  const handleDelete = async (item: GalleryItem) => {
    const ok = await confirm({
      title: 'Delete media artifact?',
      description: `Remove "${item.title}" from the Media Gallery database.`,
      confirmLabel: 'Delete Media',
      tone: 'danger',
    });
    if (!ok) return;

    const prevRows = rows;
    const nextRows = rows.filter((r) => r.id !== item.id);
    setDeletingId(item.id);
    setRows(nextRows);
    onCountChange?.(nextRows.length);

    try {
      await adminApi.deleteGalleryItem(item.id);
      toast.success('Media deleted', `"${item.title}" was removed.`);
    } catch (err) {
      setRows(prevRows);
      onCountChange?.(prevRows.length);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Delete failed',
        fallbackMessage: 'Could not delete gallery item. State was restored.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateGalleryForm(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const cleanedCategory = stripSingleLine(form.category) || 'general';
    const cleanedDesc = stripMultiline(form.description);

    const payload: GalleryItemInput = {
      title: stripSingleLine(form.title),
      image_url: sanitizeHttpUrl(form.image_url) ?? form.image_url.trim(),
      category: cleanedCategory,
      description: cleanedDesc ? cleanedDesc : null,
    };

    setSaving(true);
    setFieldErrors({});

    if (editing) {
      const targetId = editing.id;
      const prevRows = rows;
      setRows((curr) =>
        curr.map((r) => (r.id === targetId ? { ...r, ...payload } : r))
      );

      try {
        const updated = await adminApi.updateGalleryItem(targetId, payload);
        setRows((curr) => curr.map((r) => (r.id === targetId ? updated : r)));
        toast.success('Media updated', `"${updated.title}" saved.`);
        setDrawerOpen(false);
        setEditing(null);
      } catch (err) {
        setRows(prevRows);
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Save failed',
          fallbackMessage: 'Could not save gallery item changes.',
        });
      } finally {
        setSaving(false);
      }
    } else {
      try {
        const created = await adminApi.createGalleryItem(payload);
        setRows((curr) => {
          const next = [created, ...curr];
          onCountChange?.(next.length);
          return next;
        });
        toast.success('Media added', `"${created.title}" published to gallery.`);
        setDrawerOpen(false);
      } catch (err) {
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Create failed',
          fallbackMessage: 'Could not add media artifact.',
        });
      } finally {
        setSaving(false);
      }
    }
  };

  const categoryOptions = useMemo<SegmentedOption<string>[]>(() => {
    const map = new Map<string, number>();
    for (const item of rows) {
      const cat = (item.category || 'general').trim().toLowerCase();
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    const sorted = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    return [
      { id: 'all', label: 'All', count: rows.length },
      ...sorted.map(([cat, count]) => ({ id: cat, label: cat, count })),
    ];
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const cat = (r.category || 'general').trim().toLowerCase();
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        cat.includes(q) ||
        (r.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [rows, search, categoryFilter]);

  if (loading && rows.length === 0) {
    return <AdminGridSkeleton cards={6} />;
  }

  return (
    <div className="space-y-5">
      {error && <AdminErrorBanner message={error} onRetry={() => void load()} />}

      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <AdminSegmentedControl
          ariaLabel="Filter gallery by category"
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={categoryOptions}
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <AdminSearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search title, category…"
            ariaLabel="Search media gallery"
            className="sm:w-72"
          />

          <MagneticButton
            type="button"
            variant="primary"
            size="md"
            strength={0.16}
            onClick={openCreateDrawer}
            leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            className="h-10 rounded-xl whitespace-nowrap"
          >
            <span>Upload Media</span>
          </MagneticButton>
        </div>
      </div>

      {/* Gallery Grid */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<Images className="w-5 h-5" aria-hidden="true" />}
          title="Media gallery is empty"
          description="Upload PNG, JPEG, WebP, or GIF artifacts to the gallery-images bucket to populate the public Archive gallery."
          action={
            <button type="button" onClick={openCreateDrawer} className={PRIMARY_BTN_CLASS}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Upload Media</span>
            </button>
          }
        />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" aria-hidden="true" />}
          title="No matching media artifacts"
          description="No gallery items matched your search or category filter."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('all');
              }}
              className={SECONDARY_BTN_CLASS}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredRows.map((item) => (
            <SpotlightCard
              key={item.id}
              as="article"
              variant="glass"
              accent="ice"
              padding="none"
              spotlightSize={360}
              className="overflow-hidden flex flex-col"
            >
              <div className="aspect-video w-full bg-recessed border-b border-line/70 overflow-hidden relative">
                <SafeImage
                  src={item.image_url}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full spatial-glass px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink">
                  <Tag className="w-2.5 h-2.5 text-primary dark:text-secondary" aria-hidden="true" />
                  {item.category || 'general'}
                </span>
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-semibold text-sm sm:text-[15px] tracking-[-0.015em] text-ink line-clamp-1">
                      {item.title}
                    </h3>
                    {item.created_at && (
                      <span className="font-mono text-[10px] tabular-nums text-muted shrink-0 mt-1">
                        {formatShortDate(item.created_at)}
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <p className="text-xs text-body line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-line/70">
                  <SafeLink
                    href={item.image_url}
                    external
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary dark:text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 rounded"
                  >
                    <span>Open Asset</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </SafeLink>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditDrawer(item)}
                      className={ROW_ACTION_BTN_CLASS}
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => void handleDelete(item)}
                      className={DANGER_BTN_CLASS}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}

      {/* Create / Edit Drawer */}
      <AdminDrawer
        open={drawerOpen}
        onClose={() => {
          if (!saving) {
            setDrawerOpen(false);
            setEditing(null);
          }
        }}
        busy={saving}
        title={editing ? 'Edit Media Artifact' : 'Upload Media Artifact'}
        description={
          editing
            ? `Updating "${editing.title}".`
            : 'Upload a verified image or link a trusted HTTPS asset to the public gallery.'
        }
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setDrawerOpen(false);
                setEditing(null);
              }}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button
              type="submit"
              form={formId}
              disabled={saving}
              className={PRIMARY_BTN_CLASS}
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{editing ? 'Save Changes' : 'Publish Media'}</span>
            </button>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
          <ImageUploadDropzone
            folder="gallery"
            label="Media File"
            value={form.image_url}
            onUploaded={(url) => {
              setForm((p) => ({ ...p, image_url: url }));
              setFieldErrors((p) => ({ ...p, image_url: '' }));
            }}
            onClear={() => setForm((p) => ({ ...p, image_url: '' }))}
            onAuthExpired={onAuthExpired}
            disabled={saving}
          />

          <FormField
            label="Image URL"
            htmlFor="gal-image-url"
            required
            error={fieldErrors.image_url}
            hint="https:// or http://"
          >
            <input
              id="gal-image-url"
              type="url"
              value={form.image_url}
              onChange={(e) => {
                setForm((p) => ({ ...p, image_url: e.target.value }));
                setFieldErrors((p) => ({ ...p, image_url: '' }));
              }}
              placeholder="https://..."
              className={fieldErrors.image_url ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Title"
            htmlFor="gal-title"
            required
            error={fieldErrors.title}
          >
            <input
              id="gal-title"
              type="text"
              maxLength={160}
              value={form.title}
              onChange={(e) => {
                setForm((p) => ({ ...p, title: e.target.value }));
                setFieldErrors((p) => ({ ...p, title: '' }));
              }}
              placeholder="e.g. Hackathon Mainstage Keynote"
              className={fieldErrors.title ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Category"
            htmlFor="gal-category"
            error={fieldErrors.category}
            hint="Max 64 chars"
          >
            <input
              id="gal-category"
              type="text"
              maxLength={64}
              value={form.category}
              onChange={(e) => {
                setForm((p) => ({ ...p, category: e.target.value }));
                setFieldErrors((p) => ({ ...p, category: '' }));
              }}
              placeholder="events, research, zanqir…"
              className={fieldErrors.category ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
            <div className="flex flex-wrap gap-1.5 pt-2">
              {PRESET_CATEGORIES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={saving}
                  onClick={() => setForm((p) => ({ ...p, category: preset }))}
                  className={`px-2.5 py-1 rounded-full font-mono text-[11px] capitalize border transition-colors ${
                    form.category.trim().toLowerCase() === preset
                      ? 'bg-primary/15 border-primary/40 text-primary dark:text-secondary font-semibold'
                      : 'bg-recessed/70 border-line text-body hover:text-ink hover:border-ink/20'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </FormField>

          <FormField
            label="Description"
            htmlFor="gal-desc"
            error={fieldErrors.description}
            hint="Optional"
          >
            <textarea
              id="gal-desc"
              rows={3}
              maxLength={2000}
              value={form.description}
              onChange={(e) => {
                setForm((p) => ({ ...p, description: e.target.value }));
                setFieldErrors((p) => ({ ...p, description: '' }));
              }}
              placeholder="Brief caption or context for this artifact…"
              className={fieldErrors.description ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>
        </form>
      </AdminDrawer>
    </div>
  );
}
