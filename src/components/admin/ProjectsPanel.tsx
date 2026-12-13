'use client';

import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  Code2,
  ExternalLink,
  FolderKanban,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Project, ProjectCategory, ProjectInput } from '@/lib/types';
import {
  EmptyState,
  MagneticButton,
  SafeImage,
  SafeLink,
  SpotlightCard,
} from '@/components/ui';
import { AdminDrawer } from './AdminDrawer';
import { AdminListSkeleton } from './AdminSkeleton';
import {
  AdminErrorBanner,
  AdminSearchInput,
  AdminSegmentedControl,
  DANGER_BTN_CLASS,
  FormField,
  getProjectCategoryBadge,
  handleAdminApiError,
  INPUT_CLASS,
  INPUT_ERROR_CLASS,
  normalizeProjectCategory,
  PRIMARY_BTN_CLASS,
  ROW_ACTION_BTN_CLASS,
  ROW_ICON_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from './AdminPrimitives';
import { useConfirm } from './ConfirmDialog';
import { ImageUploadDropzone } from './ImageUploadDropzone';
import { useToast } from './ToastProvider';
import {
  parseTechStack,
  sanitizeHttpUrl,
  stripMultiline,
  stripSingleLine,
  validateProjectForm,
  type FieldErrors,
  type ProjectFormValues,
} from './validation';

export interface ProjectsPanelProps {
  refreshKey: number;
  openCreateSignal: boolean;
  onCreateSignalConsumed: () => void;
  onAuthExpired: () => void;
  onCountChange?: (count: number) => void;
}

const EMPTY_FORM: ProjectFormValues = {
  title: '',
  description: '',
  techStackText: '',
  image_url: '',
  live_url: '',
  github_url: '',
  featured: false,
  category: 'flagship',
};

type CategoryFilter = 'all' | ProjectCategory;

export function ProjectsPanel({
  refreshKey,
  openCreateSignal,
  onCreateSignalConsumed,
  onAuthExpired,
  onCountChange,
}: ProjectsPanelProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const formId = useId();

  const [rows, setRows] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectFormValues>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [mutatingIds, setMutatingIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listProjects();
      setRows(data);
      onCountChange?.(data.length);
    } catch (err) {
      const msg = handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Failed to load projects',
        fallbackMessage: 'Unable to retrieve projects from the API.',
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
    setEditingProject(null);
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

  const openEditDrawer = (project: Project) => {
    setEditingProject(project);
    setForm({
      title: project.title ?? '',
      description: project.description ?? '',
      techStackText: Array.isArray(project.tech_stack) ? project.tech_stack.join(', ') : '',
      image_url: project.image_url ?? '',
      live_url: project.live_url ?? '',
      github_url: project.github_url ?? '',
      featured: Boolean(project.featured),
      category: normalizeProjectCategory(project.category),
    });
    setFieldErrors({});
    setDrawerOpen(true);
  };

  const setRowMutating = (id: string, busy: boolean) => {
    setMutatingIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleToggleFeatured = async (project: Project) => {
    if (mutatingIds.has(project.id)) return;
    const prevRows = rows;
    const nextFeatured = !project.featured;

    setRowMutating(project.id, true);
    setRows((curr) =>
      curr.map((r) => (r.id === project.id ? { ...r, featured: nextFeatured } : r))
    );

    try {
      const updated = await adminApi.updateProject(project.id, { featured: nextFeatured });
      setRows((curr) => curr.map((r) => (r.id === project.id ? updated : r)));
      toast.success(
        nextFeatured ? 'Project featured' : 'Removed from featured',
        `"${project.title}" updated.`
      );
    } catch (err) {
      setRows(prevRows);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Update failed',
        fallbackMessage: 'Could not update featured status. Changes were reverted.',
      });
    } finally {
      setRowMutating(project.id, false);
    }
  };

  const handleQuickCategoryChange = async (project: Project, nextCategory: ProjectCategory) => {
    if (mutatingIds.has(project.id)) return;
    if (normalizeProjectCategory(project.category) === nextCategory) return;

    const prevRows = rows;
    setRowMutating(project.id, true);
    setRows((curr) =>
      curr.map((r) => (r.id === project.id ? { ...r, category: nextCategory } : r))
    );

    try {
      const updated = await adminApi.updateProject(project.id, { category: nextCategory });
      setRows((curr) => curr.map((r) => (r.id === project.id ? updated : r)));
      toast.success('Category updated', `"${project.title}" moved to ${nextCategory}.`);
    } catch (err) {
      setRows(prevRows);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Category update failed',
        fallbackMessage: 'Could not persist project category. State was reverted.',
      });
    } finally {
      setRowMutating(project.id, false);
    }
  };

  const handleDelete = async (project: Project) => {
    const ok = await confirm({
      title: 'Delete project?',
      description: `Permanently delete "${project.title}" from the portfolio database. This action cannot be undone.`,
      confirmLabel: 'Delete Project',
      tone: 'danger',
    });
    if (!ok) return;

    const prevRows = rows;
    const nextRows = rows.filter((r) => r.id !== project.id);
    setRowMutating(project.id, true);
    setRows(nextRows);
    onCountChange?.(nextRows.length);

    try {
      await adminApi.deleteProject(project.id);
      toast.success('Project deleted', `"${project.title}" was removed.`);
    } catch (err) {
      setRows(prevRows);
      onCountChange?.(prevRows.length);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Delete failed',
        fallbackMessage: 'Could not delete project. State was restored.',
      });
    } finally {
      setRowMutating(project.id, false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateProjectForm(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const payload: ProjectInput = {
      title: stripSingleLine(form.title),
      description: stripMultiline(form.description),
      tech_stack: parseTechStack(form.techStackText),
      image_url: sanitizeHttpUrl(form.image_url) ?? form.image_url.trim(),
      live_url: form.live_url.trim() ? sanitizeHttpUrl(form.live_url) : null,
      github_url: form.github_url.trim() ? sanitizeHttpUrl(form.github_url) : null,
      featured: form.featured,
      category: form.category,
    };

    setSaving(true);
    setFieldErrors({});

    if (editingProject) {
      const targetId = editingProject.id;
      const prevRows = rows;
      setRows((curr) =>
        curr.map((r) => (r.id === targetId ? { ...r, ...payload } : r))
      );

      try {
        const updated = await adminApi.updateProject(targetId, payload);
        setRows((curr) => curr.map((r) => (r.id === targetId ? updated : r)));
        toast.success('Project saved', `"${updated.title}" updated.`);
        setDrawerOpen(false);
        setEditingProject(null);
      } catch (err) {
        setRows(prevRows);
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Save failed',
          fallbackMessage: 'Could not save project changes.',
        });
      } finally {
        setSaving(false);
      }
    } else {
      try {
        const created = await adminApi.createProject(payload);
        setRows((curr) => {
          const next = [created, ...curr];
          onCountChange?.(next.length);
          return next;
        });
        toast.success('Project created', `"${created.title}" published to database.`);
        setDrawerOpen(false);
      } catch (err) {
        handleAdminApiError(err, {
          toast,
          onAuthExpired,
          title: 'Create failed',
          fallbackMessage: 'Could not create the new project.',
        });
      } finally {
        setSaving(false);
      }
    }
  };

  const categoryCounts = useMemo(() => {
    const out = { all: rows.length, flagship: 0, hackathon: 0, small: 0 };
    for (const r of rows) {
      out[normalizeProjectCategory(r.category)] += 1;
    }
    return out;
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (categoryFilter !== 'all' && normalizeProjectCategory(r.category) !== categoryFilter) {
        return false;
      }
      if (featuredOnly && !r.featured) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.tech_stack ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [rows, search, categoryFilter, featuredOnly]);

  const parsedTechTags = useMemo(() => parseTechStack(form.techStackText), [form.techStackText]);

  const removeTechTag = (tagToRemove: string) => {
    const remaining = parsedTechTags.filter(
      (t) => t.toLowerCase() !== tagToRemove.toLowerCase()
    );
    setForm((prev) => ({ ...prev, techStackText: remaining.join(', ') }));
  };

  if (loading && rows.length === 0) {
    return <AdminListSkeleton rows={5} />;
  }

  return (
    <div className="space-y-5">
      {error && <AdminErrorBanner message={error} onRetry={() => void load()} />}

      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <AdminSegmentedControl
            ariaLabel="Filter projects by tier"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { id: 'all', label: 'All', count: categoryCounts.all },
              { id: 'flagship', label: 'Flagship', count: categoryCounts.flagship },
              { id: 'hackathon', label: 'Hackathon', count: categoryCounts.hackathon },
              { id: 'small', label: 'Small', count: categoryCounts.small },
            ]}
          />

          <button
            type="button"
            aria-pressed={featuredOnly}
            onClick={() => setFeaturedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 ${
              featuredOnly
                ? 'bg-warning/15 text-warning border-warning/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]'
                : 'bg-recessed/80 text-body border-line hover:text-ink hover:border-ink/20'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${featuredOnly ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>Featured</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <AdminSearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search title, stack…"
            ariaLabel="Search projects"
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
            <span>New Project</span>
          </MagneticButton>
        </div>
      </div>

      {/* List / Table */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-5 h-5" aria-hidden="true" />}
          title="No projects in database"
          description="Create your first Flagship, Hackathon, or Small project build to showcase in the portfolio and archive."
          action={
            <button type="button" onClick={openCreateDrawer} className={PRIMARY_BTN_CLASS}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Project</span>
            </button>
          }
        />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" aria-hidden="true" />}
          title="No matching projects"
          description="No projects matched your current search or tier filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('all');
                setFeaturedOnly(false);
              }}
              className={SECONDARY_BTN_CLASS}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <SpotlightCard
          variant="glass"
          accent="indigo"
          padding="none"
          spotlightSize={520}
          className="overflow-hidden"
        >
          <div className="divide-y divide-line/70">
            {filteredRows.map((project) => {
              const badge = getProjectCategoryBadge(project.category);
              const busy = mutatingIds.has(project.id);

              return (
                <div
                  key={project.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4 hover:bg-surface-container/35 transition-colors"
                >
                  {/* Thumbnail + Meta */}
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-16 rounded-xl overflow-hidden border border-line bg-recessed shrink-0 shadow-card">
                      <SafeImage
                        src={project.image_url}
                        alt={project.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-semibold text-sm sm:text-[15px] tracking-[-0.015em] text-ink truncate">
                          {project.title}
                        </h3>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-medium uppercase tracking-[0.06em] border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        {project.featured && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium uppercase tracking-[0.06em] bg-warning/10 text-warning border border-warning/30">
                            <Star className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                            Featured
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-body line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>

                      {Array.isArray(project.tech_stack) && project.tech_stack.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {project.tech_stack.slice(0, 6).map((tech) => (
                            <span
                              key={tech}
                              className="px-2 py-0.5 rounded-md border border-line/70 bg-recessed/70 text-[11px] font-mono text-body"
                            >
                              {tech}
                            </span>
                          ))}
                          {project.tech_stack.length > 6 && (
                            <span className="px-1.5 py-0.5 text-[11px] font-mono text-muted">
                              +{project.tech_stack.length - 6}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 lg:justify-end">
                    <label className="sr-only" htmlFor={`cat-${project.id}`}>
                      Category for {project.title}
                    </label>
                    <select
                      id={`cat-${project.id}`}
                      value={badge.value}
                      disabled={busy}
                      onChange={(e) =>
                        void handleQuickCategoryChange(
                          project,
                          e.target.value as ProjectCategory
                        )
                      }
                      className="h-8 rounded-xl border border-line bg-recessed/80 px-2.5 text-xs font-medium text-ink focus:border-primary/65 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                    >
                      <option value="flagship">Flagship</option>
                      <option value="hackathon">Hackathon</option>
                      <option value="small">Small</option>
                    </select>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleFeatured(project)}
                      aria-label={
                        project.featured
                          ? `Unfeature ${project.title}`
                          : `Feature ${project.title}`
                      }
                      title={project.featured ? 'Remove from featured' : 'Mark as featured'}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 disabled:opacity-50 ${
                        project.featured
                          ? 'border-warning/40 bg-warning/12 text-warning'
                          : 'border-line bg-surface-raised/70 text-body hover:text-warning hover:border-warning/35'
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${project.featured ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>

                    <SafeLink
                      href={project.live_url}
                      external
                      aria-label={`Open live deployment for ${project.title}`}
                      title="Live Deployment"
                      className={ROW_ICON_BTN_CLASS}
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </SafeLink>

                    <SafeLink
                      href={project.github_url}
                      external
                      aria-label={`Open repository for ${project.title}`}
                      title="Source Repository"
                      className={ROW_ICON_BTN_CLASS}
                    >
                      <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </SafeLink>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openEditDrawer(project)}
                      className={ROW_ACTION_BTN_CLASS}
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(project)}
                      className={DANGER_BTN_CLASS}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </SpotlightCard>
      )}

      {/* Slide-Over Create / Edit Drawer */}
      <AdminDrawer
        open={drawerOpen}
        onClose={() => {
          if (!saving) {
            setDrawerOpen(false);
            setEditingProject(null);
          }
        }}
        busy={saving}
        title={editingProject ? 'Edit Project' : 'New Project'}
        description={
          editingProject
            ? `Updating "${editingProject.title}" in the Rust-backed portfolio database.`
            : 'Publish a verified project to the Engineering Archive and optional homepage showcase.'
        }
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setDrawerOpen(false);
                setEditingProject(null);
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
              <span>{editingProject ? 'Save Changes' : 'Create Project'}</span>
            </button>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormField
            label="Project Title"
            htmlFor="proj-title"
            required
            error={fieldErrors.title}
            hint={`${form.title.length}/160`}
          >
            <input
              id="proj-title"
              type="text"
              maxLength={160}
              value={form.title}
              onChange={(e) => {
                setForm((p) => ({ ...p, title: e.target.value }));
                setFieldErrors((p) => ({ ...p, title: '' }));
              }}
              placeholder="e.g. Zanqir Cognitive Runtime"
              className={fieldErrors.title ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Description"
            htmlFor="proj-description"
            required
            error={fieldErrors.description}
            hint={`${form.description.length}/4000`}
          >
            <textarea
              id="proj-description"
              rows={4}
              maxLength={4000}
              value={form.description}
              onChange={(e) => {
                setForm((p) => ({ ...p, description: e.target.value }));
                setFieldErrors((p) => ({ ...p, description: '' }));
              }}
              placeholder="Describe the architecture, outcomes, and engineering details…"
              className={fieldErrors.description ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Category Tier"
              htmlFor="proj-category"
              required
              error={fieldErrors.category}
            >
              <select
                id="proj-category"
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as ProjectCategory }))
                }
                disabled={saving}
                className={INPUT_CLASS}
              >
                <option value="flagship">Flagship Build</option>
                <option value="hackathon">Hackathon Sprint</option>
                <option value="small">Small / Practice</option>
              </select>
            </FormField>

            <div className="space-y-1.5">
              <span className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-body">
                Homepage Showcase
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={form.featured}
                disabled={saving}
                onClick={() => setForm((p) => ({ ...p, featured: !p.featured }))}
                className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 ${
                  form.featured
                    ? 'border-warning/40 bg-warning/10 text-ink'
                    : 'border-line bg-recessed/75 text-body'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Star
                    className={`w-4 h-4 ${
                      form.featured ? 'text-warning fill-current' : 'text-muted'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{form.featured ? 'Featured on Home' : 'Standard Archive'}</span>
                </span>
                <span
                  className={`w-9 h-5 rounded-full transition-colors p-0.5 flex items-center ${
                    form.featured
                      ? 'bg-primary justify-end'
                      : 'bg-surface-container-high justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-surface-raised shadow-sm" />
                </span>
              </button>
            </div>
          </div>

          <FormField
            label="Tech Stack"
            htmlFor="proj-stack"
            required
            error={fieldErrors.tech_stack}
            hint={`${parsedTechTags.length}/30 tags`}
          >
            <input
              id="proj-stack"
              type="text"
              value={form.techStackText}
              onChange={(e) => {
                setForm((p) => ({ ...p, techStackText: e.target.value }));
                setFieldErrors((p) => ({ ...p, tech_stack: '' }));
              }}
              placeholder="Rust, PyTorch, Next.js, PostgreSQL (comma-separated)"
              className={fieldErrors.tech_stack ? INPUT_ERROR_CLASS : INPUT_CLASS}
              disabled={saving}
            />
            {parsedTechTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {parsedTechTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-lg bg-recessed border border-line px-2 py-0.5 text-xs font-mono text-ink"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => removeTechTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="text-muted hover:text-ink"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </FormField>

          <ImageUploadDropzone
            folder="projects"
            label="Project Preview Image"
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
            label="Preview Image URL"
            htmlFor="proj-image-url"
            required
            error={fieldErrors.image_url}
            hint="https:// or http://"
          >
            <input
              id="proj-image-url"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Live URL"
              htmlFor="proj-live-url"
              error={fieldErrors.live_url}
              hint="Optional"
            >
              <input
                id="proj-live-url"
                type="url"
                value={form.live_url}
                onChange={(e) => {
                  setForm((p) => ({ ...p, live_url: e.target.value }));
                  setFieldErrors((p) => ({ ...p, live_url: '' }));
                }}
                placeholder="https://project.app"
                className={fieldErrors.live_url ? INPUT_ERROR_CLASS : INPUT_CLASS}
                disabled={saving}
              />
            </FormField>

            <FormField
              label="GitHub URL"
              htmlFor="proj-github-url"
              error={fieldErrors.github_url}
              hint="Optional"
            >
              <input
                id="proj-github-url"
                type="url"
                value={form.github_url}
                onChange={(e) => {
                  setForm((p) => ({ ...p, github_url: e.target.value }));
                  setFieldErrors((p) => ({ ...p, github_url: '' }));
                }}
                placeholder="https://github.com/..."
                className={fieldErrors.github_url ? INPUT_ERROR_CLASS : INPUT_CLASS}
                disabled={saving}
              />
            </FormField>
          </div>
        </form>
      </AdminDrawer>
    </div>
  );
}
