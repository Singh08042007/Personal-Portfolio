'use client';

import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  GitCommitHorizontal,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { TimelineEvent, TimelineEventInput } from '@/lib/types';
import { EmptyState, MagneticButton, SpotlightCard } from '@/components/ui';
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
  ROW_ICON_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from './AdminPrimitives';
import { useConfirm } from './ConfirmDialog';
import { useToast } from './ToastProvider';
import {
  stripMultiline,
  stripSingleLine,
  validateTimelineForm,
  type FieldErrors,
  type TimelineFormValues,
} from './validation';

export interface TimelinePanelProps {
  refreshKey: number;
  openCreateSignal: boolean;
  onCreateSignalConsumed: () => void;
  onAuthExpired: () => void;
  onCountChange?: (count: number) => void;
}

const EMPTY_FORM: TimelineFormValues = {
  role: '',
  company: '',
  description: '',
  order_index: 0,
};

function sortTimeline(items: TimelineEvent[]): TimelineEvent[] {
  return [...items].sort((a, b) => {
    if (a.order_index !== b.order_index) return a.order_index - b.order_index;
    return (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id);
  });
}

export function TimelinePanel({
  refreshKey,
  openCreateSignal,
  onCreateSignalConsumed,
  onAuthExpired,
  onCountChange,
}: TimelinePanelProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const formId = useId();

  const [rows, setRows] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<TimelineEvent | null>(null);
  const [form, setForm] = useState<TimelineFormValues>(EMPTY_FORM);
  const [orderText, setOrderText] = useState('0');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listTimeline();
      const sorted = sortTimeline(data);
      setRows(sorted);
      onCountChange?.(sorted.length);
    } catch (err) {
      const msg = handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Failed to load timeline',
        fallbackMessage: 'Unable to retrieve operational timeline milestones.',
      });
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [onAuthExpired, onCountChange, toast]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const nextOrderIndex = useMemo(() => {
    if (rows.length === 0) return 0;
    return Math.max(...rows.map((r) => r.order_index)) + 1;
  }, [rows]);

  const openCreateDrawer = useCallback(() => {
    setEditing(null);
    const nextIdx = rows.length === 0 ? 0 : Math.max(...rows.map((r) => r.order_index)) + 1;
    setForm({ ...EMPTY_FORM, order_index: nextIdx });
    setOrderText(String(nextIdx));
    setFieldErrors({});
    setDrawerOpen(true);
  }, [rows]);

  useEffect(() => {
    if (openCreateSignal) {
      openCreateDrawer();
      onCreateSignalConsumed();
    }
  }, [openCreateSignal, openCreateDrawer, onCreateSignalConsumed]);

  const openEditDrawer = (item: TimelineEvent) => {
    setEditing(item);
    setForm({
      role: item.role ?? '',
      company: item.company ?? '',
      description: item.description ?? '',
      order_index: item.order_index ?? 0,
    });
    setOrderText(String(item.order_index ?? 0));
    setFieldErrors({});
    setDrawerOpen(true);
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (reordering) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= rows.length) return;

    const current = rows[index];
    const neighbor = rows[targetIndex];
    const prevRows = rows;

    let nextCurrentOrder = neighbor.order_index;
    let nextNeighborOrder = current.order_index;

    // Handle duplicate order_index values deterministically
    if (current.order_index === neighbor.order_index) {
      if (direction === 'up') {
        nextCurrentOrder = neighbor.order_index - 1;
        nextNeighborOrder = neighbor.order_index;
      } else {
        nextCurrentOrder = neighbor.order_index + 1;
        nextNeighborOrder = neighbor.order_index;
      }
    }

    const optimistic = sortTimeline(
      rows.map((r) => {
        if (r.id === current.id) return { ...r, order_index: nextCurrentOrder };
        if (r.id === neighbor.id) return { ...r, order_index: nextNeighborOrder };
        return r;
      })
    );

    setReordering(true);
    setRows(optimistic);

    try {
      const [updatedCurrent, updatedNeighbor] = await Promise.all([
        adminApi.updateTimelineEvent(current.id, { order_index: nextCurrentOrder }),
        adminApi.updateTimelineEvent(neighbor.id, { order_index: nextNeighborOrder }),
      ]);
      setRows((curr) =>
        sortTimeline(
          curr.map((r) => {
            if (r.id === updatedCurrent.id) return updatedCurrent;
            if (r.id === updatedNeighbor.id) return updatedNeighbor;
            return r;
          })
        )
      );
      toast.success('Timeline reordered', `Moved "${current.company}" ${direction}.`);
    } catch (err) {
      setRows(prevRows);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Reorder failed',
        fallbackMessage: 'Could not update milestone sequence. Previous order was restored.',
      });
      // Re-sync in case one of the two PATCH calls succeeded before the other failed
      void load();
    } finally {
      setReordering(false);
    }
  };

  const handleDelete = async (item: TimelineEvent) => {
    const ok = await confirm({
      title: 'Delete timeline milestone?',
      description: `Remove "${item.role}" at ${item.company} from the Operational Timeline.`,
      confirmLabel: 'Delete Milestone',
      tone: 'danger',
    });
    if (!ok) return;

    const prevRows = rows;
    const nextRows = rows.filter((r) => r.id !== item.id);
    setDeletingId(item.id);
    setRows(nextRows);
    onCountChange?.(nextRows.length);

    try {
      await adminApi.deleteTimelineEvent(item.id);
      toast.success('Milestone deleted', `Removed "${item.company}".`);
    } catch (err) {
      setRows(prevRows);
      onCountChange?.(prevRows.length);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Delete failed',
        fallbackMessage: 'Could not delete timeline milestone. State was restored.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedOrder = /^-?\d+$/.test(orderText.trim())
      ? Number.parseInt(orderText.trim(), 10)
      : Number.NaN;
    const candidate: TimelineFormValues = {
      ...form,
      order_index: parsedOrder,
    };

    const errs = validateTimelineForm(candidate);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const payload: TimelineEventInput = {
      role: stripSingleLine(candidate.role),
      company: stripSingleLine(candidate.company),
      description: stripMultiline(candidate.description),
      order_index: parsedOrder,
    };

    setSaving(true);
    setFieldErrors({});

    if (editing) {
      const targetId = editing.id;
      const prevRows = rows;
      setRows((curr) =>
        sortTimeline(curr.map((r) => (r.id === targetId ? { ...r, ...payload } : r)))
      );

      try {
        const updated = await adminApi.updateTimelineEvent(targetId, payload);
        setRows((curr) =>
          sortTimeline(curr.map((r) => (r.id === targetId ? updated : r)))
        );
        toast.success('Milestone updated', `"${updated.company}" saved.`);
        setDrawerOpen(false);
        setEditing(null);
      } catch (err) {
        setRows(prevRows);
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Save failed',
          fallbackMessage: 'Could not save milestone changes.',
        });
      } finally {
        setSaving(false);
      }
    } else {
      try {
        const created = await adminApi.createTimelineEvent(payload);
        setRows((curr) => {
          const next = sortTimeline([...curr, created]);
          onCountChange?.(next.length);
          return next;
        });
        toast.success('Milestone added', `"${created.company}" added to timeline.`);
        setDrawerOpen(false);
      } catch (err) {
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Create failed',
          fallbackMessage: 'Could not create timeline milestone.',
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
        r.role.toLowerCase().includes(q) ||
        r.company.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const reorderDisabled = reordering || search.trim().length > 0;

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
          placeholder="Search role, organization…"
          ariaLabel="Search timeline milestones"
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
          <span>New Milestone</span>
        </MagneticButton>
      </div>

      {/* Timeline List */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<GitCommitHorizontal className="w-5 h-5" aria-hidden="true" />}
          title="No timeline milestones"
          description="Add roles, research phases, and leadership milestones ordered by sequence index."
          action={
            <button type="button" onClick={openCreateDrawer} className={PRIMARY_BTN_CLASS}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Milestone</span>
            </button>
          }
        />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" aria-hidden="true" />}
          title="No matching milestones"
          description="No timeline entries matched your search query."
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
        <div className="space-y-3">
          {filteredRows.map((item, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === filteredRows.length - 1;

            return (
              <SpotlightCard
                key={item.id}
                as="article"
                variant="glass"
                accent="indigo"
                padding="sm"
                spotlightSize={420}
                className="flex flex-col md:flex-row md:items-start gap-4"
              >
                {/* Sequence Index & Reorder Controls */}
                <div className="flex md:flex-col items-center gap-2 shrink-0">
                  <div className="w-11 h-11 rounded-2xl border border-line bg-recessed/85 specular-rim text-primary dark:text-secondary font-mono font-semibold text-sm flex items-center justify-center tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                  <div className="flex md:flex-row items-center gap-1">
                    <button
                      type="button"
                      disabled={reorderDisabled || isFirst}
                      onClick={() => void handleMove(idx, 'up')}
                      aria-label={`Move ${item.company} up`}
                      title={
                        search.trim()
                          ? 'Clear search to reorder'
                          : isFirst
                            ? 'Already first'
                            : 'Move up'
                      }
                      className={ROW_ICON_BTN_CLASS}
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={reorderDisabled || isLast}
                      onClick={() => void handleMove(idx, 'down')}
                      aria-label={`Move ${item.company} down`}
                      title={
                        search.trim()
                          ? 'Clear search to reorder'
                          : isLast
                            ? 'Already last'
                            : 'Move down'
                      }
                      className={ROW_ICON_BTN_CLASS}
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Body */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-semibold text-base tracking-[-0.02em] text-ink flex items-center gap-1.5">
                      <Building2
                        className="w-4 h-4 text-primary dark:text-secondary shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item.company}</span>
                    </h3>
                    <span className="px-2 py-0.5 rounded-md border border-line/80 bg-recessed/70 font-mono text-[11px] text-muted tabular-nums">
                      order_index: {item.order_index}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-primary dark:text-secondary">
                    {item.role}
                  </p>
                  <p className="text-sm text-body leading-relaxed whitespace-pre-wrap break-words">
                    {item.description}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-start">
                  <button
                    type="button"
                    disabled={reordering}
                    onClick={() => openEditDrawer(item)}
                    className={ROW_ACTION_BTN_CLASS}
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === item.id || reordering}
                    onClick={() => void handleDelete(item)}
                    className={DANGER_BTN_CLASS}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </SpotlightCard>
            );
          })}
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
        title={editing ? 'Edit Timeline Milestone' : 'New Timeline Milestone'}
        description={
          editing
            ? `Updating "${editing.company}".`
            : `Sequence index defaults to ${nextOrderIndex}. Lower numbers appear first.`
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
              <span>{editing ? 'Save Changes' : 'Create Milestone'}</span>
            </button>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormField
            label="Role / Title"
            htmlFor="tl-role"
            required
            error={fieldErrors.role}
          >
            <input
              id="tl-role"
              type="text"
              maxLength={160}
              value={form.role}
              onChange={(e) => {
                setForm((p) => ({ ...p, role: e.target.value }));
                setFieldErrors((p) => ({ ...p, role: '' }));
              }}
              placeholder="e.g. Founder & CEO"
              className={fieldErrors.role ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Company / Institution"
            htmlFor="tl-company"
            required
            error={fieldErrors.company}
          >
            <input
              id="tl-company"
              type="text"
              maxLength={160}
              value={form.company}
              onChange={(e) => {
                setForm((p) => ({ ...p, company: e.target.value }));
                setFieldErrors((p) => ({ ...p, company: '' }));
              }}
              placeholder="e.g. Zanqir Systems"
              className={fieldErrors.company ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Order Index"
            htmlFor="tl-order"
            required
            error={fieldErrors.order_index}
            hint="Sorted ascending"
          >
            <input
              id="tl-order"
              type="number"
              step={1}
              min={-1000}
              max={10000}
              value={orderText}
              onChange={(e) => {
                setOrderText(e.target.value);
                setFieldErrors((p) => ({ ...p, order_index: '' }));
              }}
              className={fieldErrors.order_index ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Description"
            htmlFor="tl-desc"
            required
            error={fieldErrors.description}
            hint={`${form.description.length}/4000`}
          >
            <textarea
              id="tl-desc"
              rows={5}
              maxLength={4000}
              value={form.description}
              onChange={(e) => {
                setForm((p) => ({ ...p, description: e.target.value }));
                setFieldErrors((p) => ({ ...p, description: '' }));
              }}
              placeholder="Outline key initiatives, systems built, and outcomes…"
              className={fieldErrors.description ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>
        </form>
      </AdminDrawer>
    </div>
  );
}
