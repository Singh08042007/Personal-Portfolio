'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Info,
  RotateCcw,
  Save,
  UserCircle2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Profile, ProfileInput } from '@/lib/types';
import { MagneticButton, SafeImage, SpotlightCard } from '@/components/ui';
import { AdminListSkeleton } from './AdminSkeleton';
import {
  AdminErrorBanner,
  FormField,
  handleAdminApiError,
  INPUT_CLASS,
  INPUT_ERROR_CLASS,
  SECONDARY_BTN_CLASS,
} from './AdminPrimitives';
import { ImageUploadDropzone } from './ImageUploadDropzone';
import { useToast } from './ToastProvider';
import {
  formatDateTime,
  sanitizeHttpUrl,
  stripSingleLine,
  validateProfileForm,
  type FieldErrors,
  type ProfileFormValues,
} from './validation';

export interface ProfilePanelProps {
  refreshKey: number;
  onAuthExpired: () => void;
}

export function ProfilePanel({ refreshKey, onAuthExpired }: ProfilePanelProps) {
  const toast = useToast();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<ProfileFormValues>({
    name: 'Deepinder Singh',
    avatar_url: '',
    timeline_watermark: 'Zanqir',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getProfile();
      setProfile(data);
      if (data) {
        setForm({
          name: data.name || 'Deepinder Singh',
          avatar_url: data.avatar_url || '',
          timeline_watermark: data.timeline_watermark?.trim() || 'Zanqir',
        });
      } else {
        setForm({
          name: 'Deepinder Singh',
          avatar_url: '',
          timeline_watermark: 'Zanqir',
        });
      }
      setFieldErrors({});
    } catch (err) {
      const msg = handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Failed to load profile',
        fallbackMessage: 'Unable to retrieve profile settings from the API.',
      });
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [onAuthExpired, toast]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const savedWatermark = profile?.timeline_watermark?.trim() || 'Zanqir';

  const isDirty =
    profile === null
      ? form.avatar_url.trim().length > 0 ||
        form.name.trim() !== 'Deepinder Singh' ||
        form.timeline_watermark.trim() !== 'Zanqir'
      : form.name !== profile.name ||
        form.avatar_url !== profile.avatar_url ||
        form.timeline_watermark !== savedWatermark;

  const handleReset = () => {
    setFieldErrors({});
    if (profile) {
      setForm({
        name: profile.name,
        avatar_url: profile.avatar_url,
        timeline_watermark: profile.timeline_watermark?.trim() || 'Zanqir',
      });
    } else {
      setForm({ name: 'Deepinder Singh', avatar_url: '', timeline_watermark: 'Zanqir' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateProfileForm(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const payload: ProfileInput = {
      name: stripSingleLine(form.name),
      avatar_url: sanitizeHttpUrl(form.avatar_url) ?? form.avatar_url.trim(),
      timeline_watermark: stripSingleLine(form.timeline_watermark) || 'Zanqir',
    };

    const prevProfile = profile;
    setSaving(true);
    setFieldErrors({});
    if (profile) {
      setProfile({ ...profile, ...payload });
    }

    try {
      const saved = await adminApi.upsertProfile(payload);
      setProfile(saved);
      setForm({
        name: saved.name,
        avatar_url: saved.avatar_url,
        timeline_watermark: saved.timeline_watermark?.trim() || 'Zanqir',
      });
      toast.success(
        'Profile updated',
        'Public hero, portrait, and timeline watermark synced.'
      );
    } catch (err) {
      setProfile(prevProfile);
      handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Profile save failed',
        fallbackMessage: 'Could not save profile settings. Previous state restored.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading && profile === null && !error) {
    return <AdminListSkeleton rows={2} />;
  }

  return (
    <div className="max-w-3xl space-y-5">
      {error && <AdminErrorBanner message={error} onRetry={() => void load()} />}

      {!loading && !error && profile === null && (
        <div
          role="status"
          className="spatial-glass rounded-2xl border-primary/30 bg-primary/[0.06] p-4 flex items-start gap-3"
        >
          <Info
            className="w-4 h-4 text-primary dark:text-secondary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-xs sm:text-sm text-ink">
            <p className="font-semibold">Profile record not initialized</p>
            <p className="text-body mt-0.5 leading-relaxed">
              Upload a portrait or provide an HTTPS image URL and click Save Profile to create the
              singleton profile row.
            </p>
          </div>
        </div>
      )}

      {/* Live Preview & Settings Spatial Card */}
      <SpotlightCard
        variant="elevated"
        accent="indigo"
        padding="none"
        spotlightSize={520}
        className="rounded-3xl overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="h-px w-full bg-gradient-to-r from-transparent via-primary/50 dark:via-secondary/55 to-transparent"
        />

        <div className="p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-line/75">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden border border-line bg-recessed specular-rim shadow-spatial shrink-0">
              <SafeImage
                src={form.avatar_url}
                alt={form.name || 'Deepinder Singh'}
                className="w-full h-full object-cover"
                fallback={
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-primary/12 to-secondary/10 text-ink">
                    <span className="font-display font-bold text-2xl tracking-[-0.04em]">DS</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] mt-0.5 text-muted">
                      Portrait
                    </span>
                  </div>
                }
              />
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.03em] text-ink truncate">
                  {form.name.trim() || 'Deepinder Singh'}
                </h2>
                {profile && !isDirty && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success/10 border border-success/25 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-success">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    Synced
                  </span>
                )}
                {isDirty && (
                  <span className="inline-flex items-center rounded-full bg-warning/10 border border-warning/30 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-warning">
                    Unsaved changes
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-body leading-relaxed">
                Singleton identity record rendered in the Homepage Hero profile card and Executive
                Research portrait frame.
              </p>
              {profile?.created_at && (
                <p className="font-mono text-[11px] text-muted flex items-center gap-1.5">
                  <UserCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    Record ID: {profile.id} · Created {formatDateTime(profile.created_at)}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="pt-6 space-y-5">
            <FormField
              label="Display Name"
              htmlFor="profile-name"
              required
              error={fieldErrors.name}
              hint={`${form.name.length}/120`}
            >
              <input
                id="profile-name"
                type="text"
                maxLength={120}
                value={form.name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, name: e.target.value }));
                  setFieldErrors((p) => ({ ...p, name: '' }));
                }}
                placeholder="Deepinder Singh"
                className={fieldErrors.name ? INPUT_ERROR_CLASS : INPUT_CLASS}
                disabled={saving}
              />
            </FormField>

            <ImageUploadDropzone
              folder="profile"
              label="Upload Portrait Image"
              value={form.avatar_url}
              onUploaded={(url) => {
                setForm((p) => ({ ...p, avatar_url: url }));
                setFieldErrors((p) => ({ ...p, avatar_url: '' }));
                toast.info(
                  'Portrait uploaded',
                  'Click "Save Profile" to apply this image to the public portfolio.'
                );
              }}
              onClear={() => setForm((p) => ({ ...p, avatar_url: '' }))}
              onAuthExpired={onAuthExpired}
              disabled={saving}
            />

            <FormField
              label="Portrait Avatar URL"
              htmlFor="profile-avatar-url"
              required
              error={fieldErrors.avatar_url}
              hint="https:// or http://"
            >
              <input
                id="profile-avatar-url"
                type="url"
                value={form.avatar_url}
                onChange={(e) => {
                  setForm((p) => ({ ...p, avatar_url: e.target.value }));
                  setFieldErrors((p) => ({ ...p, avatar_url: '' }));
                }}
                placeholder="https://..."
                className={fieldErrors.avatar_url ? INPUT_ERROR_CLASS : INPUT_CLASS}
                disabled={saving}
              />
            </FormField>

            <FormField
              label="Timeline Background Watermark"
              htmlFor="profile-timeline-watermark"
              error={fieldErrors.timeline_watermark}
              hint={`${form.timeline_watermark.length}/80`}
            >
              <input
                id="profile-timeline-watermark"
                type="text"
                maxLength={80}
                value={form.timeline_watermark}
                onChange={(e) => {
                  setForm((p) => ({ ...p, timeline_watermark: e.target.value }));
                  setFieldErrors((p) => ({ ...p, timeline_watermark: '' }));
                }}
                placeholder="Zanqir"
                className={fieldErrors.timeline_watermark ? INPUT_ERROR_CLASS : INPUT_CLASS}
                disabled={saving}
              />
              <p className="mt-1.5 text-xs text-muted">
                Large scrolling editorial wordmark displayed behind the Operational Timeline section on
                the homepage (default: Zanqir).
              </p>
            </FormField>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-line/75">
              <button
                type="button"
                disabled={saving || !isDirty}
                onClick={handleReset}
                className={SECONDARY_BTN_CLASS}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
              <MagneticButton
                type="submit"
                variant="primary"
                size="md"
                loading={saving}
                disabled={saving}
                strength={0.16}
                leftIcon={!saving ? <Save className="w-4 h-4" aria-hidden="true" /> : undefined}
                className="rounded-xl"
              >
                <span>{saving ? 'Saving Profile…' : 'Save Profile'}</span>
              </MagneticButton>
            </div>
          </form>
        </div>
      </SpotlightCard>
    </div>
  );
}
