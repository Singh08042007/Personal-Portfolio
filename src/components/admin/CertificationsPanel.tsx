'use client';

import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Calendar,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Certification, CertificationInput } from '@/lib/types';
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
  stripSingleLine,
  validateCertificationForm,
  type CertificationFormValues,
  type FieldErrors,
} from './validation';

export interface CertificationsPanelProps {
  refreshKey: number;
  openCreateSignal: boolean;
  onCreateSignalConsumed: () => void;
  onAuthExpired: () => void;
  onCountChange?: (count: number) => void;
}

const EMPTY_FORM: CertificationFormValues = {
  title: '',
  issuer: '',
  issue_date: '',
  image_url: '',
  certificate_url: '',
};

export function CertificationsPanel({
  refreshKey,
  openCreateSignal,
  onCreateSignalConsumed,
  onAuthExpired,
  onCountChange,
}: CertificationsPanelProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const formId = useId();

  const [rows, setRows] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Certification | null>(null);
  const [form, setForm] = useState<CertificationFormValues>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listCertifications();
      setRows(data);
      onCountChange?.(data.length);
    } catch (err) {
      const msg = handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Failed to load certifications',
        fallbackMessage: 'Unable to retrieve certifications from the API.',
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
      issue_date: new Date().toISOString().slice(0, 10),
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

  const openEditDrawer = (cert: Certification) => {
    setEditing(cert);
    setForm({
      title: cert.title ?? '',
      issuer: cert.issuer ?? '',
      issue_date: cert.issue_date ?? '',
      image_url: cert.image_url ?? '',
      certificate_url: cert.certificate_url ?? '',
    });
    setFieldErrors({});
    setDrawerOpen(true);
  };

  const handleDelete = async (cert: Certification) => {
    const ok = await confirm({
      title: 'Delete certification?',
      description: `Remove "${cert.title}" issued by ${cert.issuer}. This action cannot be undone.`,
      confirmLabel: 'Delete Certification',
      tone: 'danger',
    });
    if (!ok) return;

    const prevRows = rows;
    const nextRows = rows.filter((r) => r.id !== cert.id);
    setDeletingId(cert.id);
    setRows(nextRows);
    onCountChange?.(nextRows.length);

    try {
      await adminApi.deleteCertification(cert.id);
      toast.success('Certification deleted', `"${cert.title}" was removed.`);
    } catch (err) {
      setRows(prevRows);
      onCountChange?.(prevRows.length);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Delete failed',
        fallbackMessage: 'Could not delete certification. State was restored.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateCertificationForm(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const payload: CertificationInput = {
      title: stripSingleLine(form.title),
      issuer: stripSingleLine(form.issuer),
      issue_date: stripSingleLine(form.issue_date),
      image_url: sanitizeHttpUrl(form.image_url) ?? form.image_url.trim(),
      certificate_url: form.certificate_url.trim()
        ? sanitizeHttpUrl(form.certificate_url)
        : null,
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
        const updated = await adminApi.updateCertification(targetId, payload);
        setRows((curr) => curr.map((r) => (r.id === targetId ? updated : r)));
        toast.success('Certification updated', `"${updated.title}" saved.`);
        setDrawerOpen(false);
        setEditing(null);
      } catch (err) {
        setRows(prevRows);
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Save failed',
          fallbackMessage: 'Could not save certification changes.',
        });
      } finally {
        setSaving(false);
      }
    } else {
      try {
        const created = await adminApi.createCertification(payload);
        setRows((curr) => {
          const next = [created, ...curr];
          onCountChange?.(next.length);
          return next;
        });
        toast.success('Certification added', `"${created.title}" published.`);
        setDrawerOpen(false);
      } catch (err) {
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Create failed',
          fallbackMessage: 'Could not create certification.',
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
        r.issuer.toLowerCase().includes(q) ||
        r.issue_date.toLowerCase().includes(q)
    );
  }, [rows, search]);

  if (loading && rows.length === 0) {
    return <AdminGridSkeleton cards={6} />;
  }

  return (
    <div className="space-y-5">
      {error && <AdminErrorBanner message={error} onRetry={() => void load()} />}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search title, issuer, date…"
          ariaLabel="Search certifications"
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
          <span>New Certification</span>
        </MagneticButton>
      </div>

      {/* Cards Grid */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<Award className="w-5 h-5" aria-hidden="true" />}
          title="No certifications recorded"
          description="Upload and verify technical credentials so they appear in the public Engineering Archive."
          action={
            <button type="button" onClick={openCreateDrawer} className={PRIMARY_BTN_CLASS}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Certification</span>
            </button>
          }
        />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" aria-hidden="true" />}
          title="No matching certifications"
          description="No certifications matched your search query."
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredRows.map((cert) => (
            <SpotlightCard
              key={cert.id}
              as="article"
              variant="glass"
              accent="indigo"
              padding="none"
              spotlightSize={360}
              className="overflow-hidden flex flex-col"
            >
              <div className="h-44 w-full bg-recessed border-b border-line/70 overflow-hidden">
                <SafeImage
                  src={cert.image_url}
                  alt={`${cert.title} certificate`}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted font-mono">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      {formatShortDate(cert.issue_date)}
                    </span>
                    <BadgeCheck
                      className="w-4 h-4 text-primary dark:text-secondary shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-display font-semibold text-sm sm:text-[15px] tracking-[-0.015em] text-ink line-clamp-2">
                    {cert.title}
                  </h3>
                  <p className="text-xs font-medium text-body">{cert.issuer}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line/70">
                  <SafeLink
                    href={cert.certificate_url}
                    external
                    fallback={
                      <span className="text-[11px] font-mono text-muted">
                        No verify URL
                      </span>
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary dark:text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 rounded"
                  >
                    <span>Verify</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </SafeLink>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditDrawer(cert)}
                      className={ROW_ACTION_BTN_CLASS}
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === cert.id}
                      onClick={() => void handleDelete(cert)}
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
        title={editing ? 'Edit Certification' : 'New Certification'}
        description={
          editing
            ? `Updating "${editing.title}".`
            : 'Add a verified credential with certificate preview and optional verification link.'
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
              <span>{editing ? 'Save Changes' : 'Create Certification'}</span>
            </button>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormField
            label="Certification Title"
            htmlFor="cert-title"
            required
            error={fieldErrors.title}
          >
            <input
              id="cert-title"
              type="text"
              maxLength={160}
              value={form.title}
              onChange={(e) => {
                setForm((p) => ({ ...p, title: e.target.value }));
                setFieldErrors((p) => ({ ...p, title: '' }));
              }}
              placeholder="e.g. Deep Neural Networks Specialist"
              className={fieldErrors.title ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Issuing Organization"
            htmlFor="cert-issuer"
            required
            error={fieldErrors.issuer}
          >
            <input
              id="cert-issuer"
              type="text"
              maxLength={160}
              value={form.issuer}
              onChange={(e) => {
                setForm((p) => ({ ...p, issuer: e.target.value }));
                setFieldErrors((p) => ({ ...p, issuer: '' }));
              }}
              placeholder="e.g. NVIDIA Deep Learning Institute"
              className={fieldErrors.issuer ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Issue Date"
            htmlFor="cert-date"
            required
            error={fieldErrors.issue_date}
            hint="YYYY-MM-DD"
          >
            <input
              id="cert-date"
              type="text"
              maxLength={32}
              value={form.issue_date}
              onChange={(e) => {
                setForm((p) => ({ ...p, issue_date: e.target.value }));
                setFieldErrors((p) => ({ ...p, issue_date: '' }));
              }}
              placeholder="2025-03-15"
              className={fieldErrors.issue_date ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <ImageUploadDropzone
            folder="certifications"
            label="Certificate Image"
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
            label="Certificate Image URL"
            htmlFor="cert-image-url"
            required
            error={fieldErrors.image_url}
            hint="https:// or http://"
          >
            <input
              id="cert-image-url"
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
            label="Credential Verification URL"
            htmlFor="cert-verify-url"
            error={fieldErrors.certificate_url}
            hint="Optional"
          >
            <input
              id="cert-verify-url"
              type="url"
              value={form.certificate_url}
              onChange={(e) => {
                setForm((p) => ({ ...p, certificate_url: e.target.value }));
                setFieldErrors((p) => ({ ...p, certificate_url: '' }));
              }}
              placeholder="https://issuer.org/verify/..."
              className={fieldErrors.certificate_url ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>
        </form>
      </AdminDrawer>
    </div>
  );
}
