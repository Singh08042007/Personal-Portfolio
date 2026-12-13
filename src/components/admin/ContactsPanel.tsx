'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Inbox,
  Mail,
  Search,
  Trash2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { ContactMessage } from '@/lib/types';
import { EmptyState, SpotlightCard } from '@/components/ui';
import { AdminListSkeleton } from './AdminSkeleton';
import {
  AdminErrorBanner,
  AdminSearchInput,
  AdminSegmentedControl,
  buildSafeMailtoHref,
  DANGER_BTN_CLASS,
  handleAdminApiError,
  ROW_ACTION_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from './AdminPrimitives';
import { useConfirm } from './ConfirmDialog';
import { useToast } from './ToastProvider';
import { formatDateTime } from './validation';

export interface ContactsPanelProps {
  refreshKey: number;
  onAuthExpired: () => void;
  onCountChange?: (count: number) => void;
}

type ContactFilter = 'all' | 'portfolio' | 'zanqir';

function isZanqirSignup(msg: ContactMessage): boolean {
  return msg.subject?.trim().toLowerCase() === 'zanqir beta sign up';
}

export function ContactsPanel({
  refreshKey,
  onAuthExpired,
  onCountChange,
}: ContactsPanelProps) {
  const toast = useToast();
  const confirm = useConfirm();

  const [rows, setRows] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ContactFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listContacts();
      setRows(data);
      onCountChange?.(data.length);
    } catch (err) {
      const msg = handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Failed to load contacts',
        fallbackMessage: 'Unable to retrieve inbox transmissions.',
      });
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [onAuthExpired, onCountChange, toast]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const counts = useMemo(() => {
    let zanqir = 0;
    for (const r of rows) {
      if (isZanqirSignup(r)) zanqir += 1;
    }
    return {
      all: rows.length,
      portfolio: rows.length - zanqir,
      zanqir,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === 'zanqir' && !isZanqirSignup(r)) return false;
      if (filter === 'portfolio' && isZanqirSignup(r)) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.subject ?? '').toLowerCase().includes(q) ||
        r.message.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, search]);

  const handleDelete = async (msg: ContactMessage) => {
    const ok = await confirm({
      title: 'Delete contact message?',
      description: `Permanently remove the message from ${msg.name} (${msg.email}). This action cannot be undone.`,
      confirmLabel: 'Delete Message',
      tone: 'danger',
    });
    if (!ok) return;

    const prevRows = rows;
    const nextRows = rows.filter((r) => r.id !== msg.id);
    setDeletingId(msg.id);
    setRows(nextRows);
    onCountChange?.(nextRows.length);
    if (expandedId === msg.id) setExpandedId(null);

    try {
      await adminApi.deleteContact(msg.id);
      toast.success('Message deleted', `Removed transmission from ${msg.name}.`);
    } catch (err) {
      // Rollback optimistic removal
      setRows(prevRows);
      onCountChange?.(prevRows.length);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Delete failed',
        fallbackMessage: 'Could not delete the contact message. State was restored.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  if (loading && rows.length === 0) {
    return <AdminListSkeleton rows={5} />;
  }

  return (
    <div className="space-y-5">
      {error && <AdminErrorBanner message={error} onRetry={() => void load()} />}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <AdminSegmentedControl
          ariaLabel="Filter contacts by source"
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'All Submissions', count: counts.all },
            { id: 'portfolio', label: 'Portfolio Inquiries', count: counts.portfolio },
            { id: 'zanqir', label: 'Zanqir Beta', count: counts.zanqir },
          ]}
        />

        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search sender, email, subject…"
          ariaLabel="Search contact messages"
          className="lg:w-80"
        />
      </div>

      {/* Message List */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<Inbox className="w-5 h-5" aria-hidden="true" />}
          title="Inbox is clear"
          description="Incoming portfolio inquiries and Zanqir private beta requests will appear here."
        />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" aria-hidden="true" />}
          title="No matching transmissions"
          description="No contact submissions matched your current search or source filter."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
              className={SECONDARY_BTN_CLASS}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredRows.map((msg) => {
            const expanded = expandedId === msg.id;
            const zanqir = isZanqirSignup(msg);
            const mailto = buildSafeMailtoHref(msg.email, msg.subject);

            return (
              <SpotlightCard
                key={msg.id}
                as="article"
                variant="glass"
                accent={zanqir ? 'ice' : 'indigo'}
                padding="sm"
                spotlightSize={420}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-semibold text-sm sm:text-[15px] tracking-[-0.015em] text-ink">
                        {msg.name}
                      </h3>
                      <span className="font-mono text-xs text-primary dark:text-secondary break-all">
                        {msg.email}
                      </span>
                      {zanqir ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-medium uppercase tracking-[0.06em] bg-secondary/10 text-secondary border border-secondary/25">
                          Zanqir Beta
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-medium uppercase tracking-[0.06em] bg-primary/10 text-primary dark:text-secondary border border-primary/25">
                          Portfolio
                        </span>
                      )}
                      <span className="font-mono text-[11px] tabular-nums text-muted ml-auto md:ml-0">
                        {formatDateTime(msg.created_at)}
                      </span>
                    </div>

                    {msg.subject && (
                      <p className="text-xs font-medium text-ink">
                        Subject:{' '}
                        <span className="font-normal text-body">{msg.subject}</span>
                      </p>
                    )}

                    <p
                      className={`text-sm text-body leading-relaxed whitespace-pre-wrap break-words ${
                        expanded ? '' : 'line-clamp-2'
                      }`}
                    >
                      {msg.message}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setExpandedId(expanded ? null : msg.id)}
                      className={ROW_ACTION_BTN_CLASS}
                    >
                      {expanded ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Collapse</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Expand</span>
                        </>
                      )}
                    </button>

                    {mailto && (
                      <a
                        href={mailto}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary dark:text-secondary hover:bg-primary hover:text-on-primary hover:border-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                      >
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reply</span>
                      </a>
                    )}

                    <button
                      type="button"
                      disabled={deletingId === msg.id}
                      onClick={() => void handleDelete(msg)}
                      className={DANGER_BTN_CLASS}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
