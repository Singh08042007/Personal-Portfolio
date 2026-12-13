'use client';

import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  Calendar,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Achievement, AchievementInput } from '@/lib/types';
import {
  EmptyState,
  MagneticButton,
  SafeImage,
  SpotlightCard,
} from '@/components/ui';
import { AdminDrawer } from './AdminDrawer';
import { AdminListSkeleton } from './AdminSkeleton';
import {
  AdminErrorBanner,
  AdminSearchInput,
  DANGER_BTN_CLASS,
  FormField,
  handleAdminApiError,
  INPUT_CLASS,
  INPUT_ERROR_CLASS,
  PRIMARY_BTN_CLASS,
  ROW_ACTION_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from './AdminPrimitives';
import { useConfirm } from './ConfirmDialog';
import { ImageUploadDropzone } from './ImageUploadDropzone';
import { useToast } from './ToastProvider';
import {
  formatShortDate,
  sanitizeHttpUrl,
  stripMultiline,
  stripSingleLine,
  validateAchievementForm,
  type AchievementFormValues,
  type FieldErrors,
} from './validation';

export interface AchievementsPanelProps {
  refreshKey: number;
  openCreateSignal: boolean;
  onCreateSignalConsumed: () => void;
  onAuthExpired: () => void;
  onCountChange?: (count: number) => void;
}

const EMPTY_FORM: AchievementFormValues = {
  title: '',
  description: '',
  date: '',
  image_url: '',
};

export function AchievementsPanel({
  refreshKey,
  openCreateSignal,
  onCreateSignalConsumed,
  onAuthExpired,
  onCountChange,
}: AchievementsPanelProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const formId = useId();

  const [rows, setRows] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Achievement | null>(null);
  const [form, setForm] = useState<AchievementFormValues>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listAchievements();
      setRows(data);
      onCountChange?.(data.length);
    } catch (err) {
      const msg = handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Failed to load achievements',
        fallbackMessage: 'Unable to retrieve achievements from the API.',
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
    setForm({
      ...EMPTY_FORM,
      date: new Date().toISOString().slice(0, 10),
    });
    setFieldErrors({});
    setDrawerOpen(true);
  }, []);

  useEffect(() => {
    if (openCreateSignal) {
      openCreateDrawer();
      onCreateSignalConsumed();
    }
  }, [openCreateSignal, openCreateDrawer, onCreateSignalConsumed]);

  const openEditDrawer = (item: Achievement) => {
    setEditing(item);
    setForm({
      title: item.title ?? '',
      description: item.description ?? '',
      date: item.date ?? '',
      image_url: item.image_url ?? '',
    });
    setFieldErrors({});
    setDrawerOpen(true);
  };

  const handleDelete = async (item: Achievement) => {
    const ok = await confirm({
      title: 'Delete achievement?',
      description: `Remove "${item.title}" permanently from the portfolio database.`,
      confirmLabel: 'Delete Achievement',
      tone: 'danger',
    });
    if (!ok) return;

    const prevRows = rows;
    const nextRows = rows.filter((r) => r.id !== item.id);
    setDeletingId(item.id);
    setRows(nextRows);
    onCountChange?.(nextRows.length);

    try {
      await adminApi.deleteAchievement(item.id);
      toast.success('Achievement deleted', `"${item.title}" was removed.`);
    } catch (err) {
      setRows(prevRows);
      onCountChange?.(prevRows.length);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Delete failed',
        fallbackMessage: 'Could not delete achievement. State was restored.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateAchievementForm(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const payload: AchievementInput = {
      title: stripSingleLine(form.title),
      description: stripMultiline(form.description),
      date: stripSingleLine(form.date),
      image_url: form.image_url.trim() ? sanitizeHttpUrl(form.image_url) : null,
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
        const updated = await adminApi.updateAchievement(targetId, payload);
        setRows((curr) => curr.map((r) => (r.id === targetId ? updated : r)));
        toast.success('Achievement updated', `"${updated.title}" saved.`);
        setDrawerOpen(false);
        setEditing(null);
      } catch (err) {
        setRows(prevRows);
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Save failed',
          fallbackMessage: 'Could not save achievement changes.',
        });
      } finally {
        setSaving(false);
      }
    } else {
      try {
        const created = await adminApi.createAchievement(payload);
        setRows((curr) => {
          const next = [created, ...curr];
          onCountChange?.(next.length);
          return next;
        });
        toast.success('Achievement added', `"${created.title}" published.`);
        setDrawerOpen(false);
      } catch (err) {
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Create failed',
          fallbackMessage: 'Could not create achievement.',
        });
      } finally {
        setSaving(false);
      }
    }
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.date.toLowerCase().includes(q)
    );
  }, [rows, search]);

  if (loading && rows.length === 0) {
    return <AdminListSkeleton rows={4} />;
  }

  return (
    <div className="space-y-5">
      {error && <AdminErrorBanner message={error} onRetry={() => void load()} />}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search honors, hackathons…"
          ariaLabel="Search achievements"
          className="sm:w-80"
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
          <span>New Achievement</span>
        </MagneticButton>
      </div>

      {/* Achievements Grid */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<Trophy className="w-5 h-5" aria-hidden="true" />}
          title="No achievements recorded"
          description="Document hackathon wins, research distinctions, and competitive awards."
          action={
            <button type="button" onClick={openCreateDrawer} className={PRIMARY_BTN_CLASS}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Achievement</span>
            </button>
          }
        />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" aria-hidden="true" />}
          title="No matching achievements"
          description="No achievement records matched your search query."
          action={
            <button
              type="button"
              onClick={() => setSearch('')}
              className={SECONDARY_BTN_CLASS}
            >
              Clear Search
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredRows.map((item) => (
            <SpotlightCard
              key={item.id}
              as="article"
              variant="glass"
              accent="chrome"
              padding="sm"
              spotlightSize={380}
              className="flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl border border-line bg-recessed overflow-hidden shrink-0 flex items-center justify-center shadow-card">
                  <SafeImage
                    src={item.image_url}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    fallback={
                      <div className="w-full h-full flex items-center justify-center bg-warning/10 text-warning">
                        <Trophy className="w-5 h-5" aria-hidden="true" />
                      </div>
                    }
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tabular-nums text-primary dark:text-secondary">
                    <Calendar className="w-3 h-3" aria-hidden="true" />
                    {formatShortDate(item.date)}
                  </span>
                  <h3 className="font-display font-semibold text-sm sm:text-[15px] tracking-[-0.015em] text-ink">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-body leading-relaxed whitespace-pre-wrap break-words">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-line/70">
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
        title={editing ? 'Edit Achievement' : 'New Achievement'}
        description={
          editing
            ? `Updating "${editing.title}".`
            : 'Record a verified competition award, honor, or milestone.'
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
              <span>{editing ? 'Save Changes' : 'Create Achievement'}</span>
            </button>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormField
            label="Achievement Title"
            htmlFor="ach-title"
            required
            error={fieldErrors.title}
          >
            <input
              id="ach-title"
              type="text"
              maxLength={160}
              value={form.title}
              onChange={(e) => {
                setForm((p) => ({ ...p, title: e.target.value }));
                setFieldErrors((p) => ({ ...p, title: '' }));
              }}
              placeholder="e.g. Hack-N-Win 3.0 Finalist"
              className={fieldErrors.title ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Date"
            htmlFor="ach-date"
            required
            error={fieldErrors.date}
            hint="YYYY-MM-DD"
          >
            <input
              id="ach-date"
              type="text"
              maxLength={32}
              value={form.date}
              onChange={(e) => {
                setForm((p) => ({ ...p, date: e.target.value }));
                setFieldErrors((p) => ({ ...p, date: '' }));
              }}
              placeholder="2025-04-10"
              className={fieldErrors.date ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Description"
            htmlFor="ach-desc"
            required
            error={fieldErrors.description}
            hint={`${form.description.length}/4000`}
          >
            <textarea
              id="ach-desc"
              rows={4}
              maxLength={4000}
              value={form.description}
              onChange={(e) => {
                setForm((p) => ({ ...p, description: e.target.value }));
                setFieldErrors((p) => ({ ...p, description: '' }));
              }}
              placeholder="Describe the context, impact, and distinction…"
              className={fieldErrors.description ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <ImageUploadDropzone
            folder="achievements"
            label="Optional Media Image"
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
            label="Optional Image URL"
            htmlFor="ach-image-url"
            error={fieldErrors.image_url}
            hint="Optional"
          >
            <input
              id="ach-image-url"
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
        </form>
      </AdminDrawer>
    </div>
  );
}
