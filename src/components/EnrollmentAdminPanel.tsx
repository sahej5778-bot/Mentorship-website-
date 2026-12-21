import { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {
  buildWhatsAppContactUrl,
  ENROLLMENT_STATUS_BADGE_CLASSES,
  ENROLLMENT_STATUSES,
  escapeCsvCell,
  SERVICE_LABELS_MAP,
} from '../data/enrollmentConfig';
import { EnrollmentRecord, EnrollmentStatus, ServiceId } from '../types/seatSprint';

interface EnrollmentAdminPanelProps {
  enrollments: EnrollmentRecord[];
  isLoading: boolean;
  setupRequired: boolean;
  error: string | null;
  onRefresh: () => void;
  onUpdateStatus: (id: string, status: EnrollmentStatus) => Promise<void>;
  onSaveNotes: (id: string, notes: string) => Promise<void>;
  onDeleteEnrollment: (id: string) => Promise<void>;
}

const SERVICE_IDS: ServiceId[] = ['chat-7d', 'one-to-one', 'test-analysis', 'long-term'];

function formatIstDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  });
}

export function EnrollmentAdminPanel({
  enrollments,
  isLoading,
  setupRequired,
  error,
  onRefresh,
  onUpdateStatus,
  onSaveNotes,
  onDeleteEnrollment,
}: EnrollmentAdminPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<EnrollmentStatus | 'All'>('All');
  const [serviceFilter, setServiceFilter] = useState<ServiceId | 'All'>('All');

  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const byStatus: Record<EnrollmentStatus, number> = {
      New: 0,
      Contacted: 0,
      Onboarding: 0,
      Active: 0,
      Completed: 0,
    };
    const byService: Record<ServiceId, number> = {
      'chat-7d': 0,
      'one-to-one': 0,
      'test-analysis': 0,
      'long-term': 0,
    };
    enrollments.forEach((item) => {
      byStatus[item.status] = (byStatus[item.status] ?? 0) + 1;
      byService[item.serviceId] = (byService[item.serviceId] ?? 0) + 1;
    });
    return {
      total: enrollments.length,
      byStatus,
      byService,
    };
  }, [enrollments]);

  const filteredEnrollments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrollments.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (serviceFilter !== 'All' && item.serviceId !== serviceFilter) return false;
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.whatsapp.toLowerCase().includes(q) ||
        item.serviceTitle.toLowerCase().includes(q) ||
        item.planVariant.toLowerCase().includes(q) ||
        item.preparationStage.toLowerCase().includes(q) ||
        item.mainGoal.toLowerCase().includes(q) ||
        item.adminNotes.toLowerCase().includes(q)
      );
    });
  }, [enrollments, searchQuery, statusFilter, serviceFilter]);

  const handleExportCsv = () => {
    const headers = [
      'Full Name',
      'Email',
      'WhatsApp',
      'Selected Service',
      'Plan Variant',
      'Preparation Stage',
      'Status',
      'Main Goal / Problem',
      'Private Admin Notes',
      'Enrollment Date (IST)',
    ];

    const rows = filteredEnrollments.map((item) => [
      escapeCsvCell(item.fullName),
      escapeCsvCell(item.email),
      escapeCsvCell(item.whatsapp),
      escapeCsvCell(item.serviceTitle),
      escapeCsvCell(item.planVariant),
      escapeCsvCell(item.preparationStage),
      escapeCsvCell(item.status),
      escapeCsvCell(item.mainGoal),
      escapeCsvCell(item.adminNotes),
      escapeCsvCell(formatIstDateTime(item.createdAt)),
    ]);

    const csv = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `seat-sprint-enrollments-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleStatusSelect = async (id: string, status: EnrollmentStatus) => {
    setUpdatingStatusId(id);
    try {
      await onUpdateStatus(id, status);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleSaveNoteClick = async (item: EnrollmentRecord) => {
    const nextNotes = draftNotes[item.id] ?? item.adminNotes;
    setSavingNoteId(item.id);
    try {
      await onSaveNotes(item.id, nextNotes);
      setSavedNoteId(item.id);
      window.setTimeout(() => {
        setSavedNoteId((curr) => (curr === item.id ? null : curr));
      }, 2000);
    } finally {
      setSavingNoteId(null);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteEnrollment(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {setupRequired && (
        <div className="p-gutter-md rounded-lg bg-light-surface-container border border-light-outline-variant font-body text-body-sm text-light-primary">
          Run <span className="font-mono font-semibold">supabase/enrollments.sql</span> once in your
          Supabase SQL Editor to activate Enrollment Management.
        </div>
      )}

      {error && !setupRequired && (
        <div
          role="alert"
          className="p-gutter-md rounded-lg bg-light-error-container text-light-on-error-container font-body text-body-sm flex items-center justify-between gap-gutter-sm"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="px-gutter-sm py-1 rounded-sm border border-current font-label text-[12px] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
        <div className="p-gutter-md rounded-lg bg-light-primary text-light-on-primary">
          <span className="block font-label text-[11px] uppercase tracking-wider text-light-primary-container">
            Total Enrollments
          </span>
          <span className="font-mono text-headline-md tabular-nums">{stats.total}</span>
        </div>
        <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant">
          <span className="block font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
            New
          </span>
          <span className="font-mono text-headline-md text-light-secondary tabular-nums">
            {stats.byStatus.New}
          </span>
        </div>
        <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant">
          <span className="block font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
            Contacted / Onboarding
          </span>
          <span className="font-mono text-headline-md text-light-primary tabular-nums">
            {stats.byStatus.Contacted + stats.byStatus.Onboarding}
          </span>
        </div>
        <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant">
          <span className="block font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
            Active / Completed
          </span>
          <span className="font-mono text-headline-md text-success tabular-nums">
            {stats.byStatus.Active + stats.byStatus.Completed}
          </span>
        </div>
      </div>

      {/* Service-wise Statistics */}
      <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-light-primary">
            Service-wise Enrollment Breakdown
          </span>
          <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
            {stats.total} total
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-1">
          {SERVICE_IDS.map((svcId) => {
            const count = stats.byService[svcId];
            const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
            return (
              <div key={svcId} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-body text-light-on-surface truncate">
                    {SERVICE_LABELS_MAP[svcId]}
                  </span>
                  <span className="font-mono text-light-primary font-semibold tabular-nums shrink-0 ml-2">
                    {count}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-light-surface border border-light-outline-variant overflow-hidden">
                  <div
                    className="h-full bg-light-secondary transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Search, Filter & Export Toolbar */}
      <div className="flex flex-col sm:flex-row gap-gutter-xs">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, email, WhatsApp, goal..."
            className="w-full pl-9 pr-gutter-md py-2 rounded-md bg-light-surface border border-light-outline-variant font-body text-body-sm text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as EnrollmentStatus | 'All')}
          className="px-gutter-sm py-2 rounded-md bg-light-surface border border-light-outline-variant font-body text-body-sm text-light-primary"
        >
          <option value="All">All Statuses</option>
          {ENROLLMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by service"
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value as ServiceId | 'All')}
          className="px-gutter-sm py-2 rounded-md bg-light-surface border border-light-outline-variant font-body text-body-sm text-light-primary"
        >
          <option value="All">All Services</option>
          {SERVICE_IDS.map((svcId) => (
            <option key={svcId} value={svcId}>
              {SERVICE_LABELS_MAP[svcId]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
          Showing {filteredEnrollments.length} of {enrollments.length} enrolled student(s)
        </span>
        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-md border border-light-outline-variant bg-light-surface font-label text-[12px] text-light-primary hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredEnrollments.length === 0}
            className="inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-md bg-light-primary text-light-on-primary font-label text-[12px] hover:bg-light-secondary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Enrollments List */}
      {isLoading ? (
        <div className="flex flex-col gap-gutter-sm" aria-label="Loading enrollments">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse"
            />
          ))}
        </div>
      ) : filteredEnrollments.length === 0 ? (
        <div className="p-gutter-xl rounded-lg border border-dashed border-light-outline-variant text-center font-body text-body-sm text-light-on-surface-variant">
          {enrollments.length === 0
            ? 'No students have enrolled yet. New free enrollments will appear here automatically.'
            : 'No enrollments match your current search or filters.'}
        </div>
      ) : (
        <ul className="flex flex-col gap-gutter-sm">
          {filteredEnrollments.map((item) => {
            const waUrl = buildWhatsAppContactUrl(item.whatsapp, item.fullName, item.serviceTitle);
            const currentNote = draftNotes[item.id] ?? item.adminNotes;
            const isNoteDirty = currentNote !== item.adminNotes;

            return (
              <li
                key={item.id}
                className="p-gutter-md rounded-lg bg-light-surface border border-light-outline-variant shadow-xs flex flex-col gap-gutter-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-title text-title-md text-light-primary">{item.fullName}</p>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border font-label text-[11px] ${ENROLLMENT_STATUS_BADGE_CLASSES[item.status]}`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-secondary font-medium">
                      {item.serviceTitle}
                      {item.planVariant ? ` · ${item.planVariant}` : ''}
                    </p>
                    <p className="font-body text-[12px] text-light-on-surface-variant">
                      {item.preparationStage} · Enrolled {formatIstDateTime(item.createdAt)} IST
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                    <select
                      aria-label={`Status for ${item.fullName}`}
                      value={item.status}
                      disabled={updatingStatusId === item.id}
                      onChange={(e) => {
                        void handleStatusSelect(item.id, e.target.value as EnrollmentStatus);
                      }}
                      className="px-gutter-xs py-1 rounded-md bg-light-surface-container-low border border-light-outline-variant font-label text-[12px] text-light-primary cursor-pointer disabled:opacity-60"
                    >
                      {ENROLLMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-md bg-success text-white font-label text-[12px] hover:opacity-90 transition-opacity whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>WhatsApp</span>
                        <ExternalLink className="w-3 h-3 opacity-85" aria-hidden="true" />
                      </a>
                    )}

                    <button
                      type="button"
                      aria-label={`Delete enrollment for ${item.fullName}`}
                      onClick={() =>
                        setConfirmDeleteId((curr) => (curr === item.id ? null : item.id))
                      }
                      className="p-1.5 rounded-sm text-light-outline hover:text-light-error cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Contact Row */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-body text-light-on-surface">
                  <span className="truncate">{item.email}</span>
                  <span className="font-mono text-light-primary tabular-nums">{item.whatsapp}</span>
                </div>

                {/* Student Goal */}
                {item.mainGoal && (
                  <p className="font-body text-body-sm text-light-on-surface bg-light-surface-container-low p-gutter-sm rounded-sm border border-light-outline-variant">
                    <span className="font-label font-semibold text-light-primary">Goal: </span>
                    {item.mainGoal}
                  </p>
                )}

                {/* Inline Delete Confirmation */}
                {confirmDeleteId === item.id && (
                  <div
                    role="alertdialog"
                    className="p-gutter-sm px-gutter-md rounded-md bg-light-error-container text-light-on-error-container flex flex-wrap items-center justify-between gap-gutter-sm"
                  >
                    <span className="font-body text-body-sm">
                      Permanently delete {item.fullName}&rsquo;s enrollment?
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-gutter-sm py-1 rounded-sm bg-white border border-light-outline-variant font-label text-[12px] text-light-primary cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => {
                          void handleConfirmDelete(item.id);
                        }}
                        className="px-gutter-sm py-1 rounded-sm bg-light-error text-white font-label text-[12px] cursor-pointer disabled:opacity-60"
                      >
                        {deletingId === item.id ? 'Deleting…' : 'Confirm Delete'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Private Admin Notes */}
                <div className="pt-gutter-xs border-t border-light-outline-variant flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <label
                      htmlFor={`admin-note-${item.id}`}
                      className="font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant"
                    >
                      Private Admin Notes
                    </label>
                    {savedNoteId === item.id && (
                      <span className="font-label text-[11px] text-success">Saved</span>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-gutter-xs">
                    <textarea
                      id={`admin-note-${item.id}`}
                      rows={2}
                      maxLength={2000}
                      value={currentNote}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Add private follow-up notes (only visible to admin)..."
                      className="flex-1 px-gutter-sm py-1.5 rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-primary focus:outline-none focus:ring-2 focus:ring-electric"
                    />
                    <button
                      type="button"
                      disabled={savingNoteId === item.id || !isNoteDirty}
                      onClick={() => {
                        void handleSaveNoteClick(item);
                      }}
                      className="self-start sm:self-end inline-flex items-center justify-center gap-1 px-gutter-md py-1.5 rounded-md border border-light-primary text-light-primary font-label text-[12px] hover:bg-light-primary hover:text-light-on-primary transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{savingNoteId === item.id ? 'Saving…' : 'Save Note'}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
