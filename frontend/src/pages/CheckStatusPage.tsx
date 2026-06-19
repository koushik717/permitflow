import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  X,
  ChevronDown,
  ChevronUp,
  FileText,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  User,
  MapPin,
  Hash,
  SlidersHorizontal,
  Loader2,
  Link as LinkIcon,
  Bot,
  Workflow,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { searchPermits, getPermits } from '../api/permits';
import type { PermitApplication, PermitStatus, WorkflowLogEntry } from '../types';
import StatusBadge from '../components/StatusBadge';
import PermitCard from '../components/PermitCard';
import LoadingSpinner from '../components/LoadingSpinner';

// ─── Timeline ─────────────────────────────────────────────────────
function WorkflowTimeline({ entries }: { entries: WorkflowLogEntry[] }) {
  const sorted = [...entries].sort(
    (a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
  );

  function formatDate(str: string) {
    try {
      return new Date(str).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return str;
    }
  }

  function getDotClass(entry: WorkflowLogEntry) {
    if (entry.newStatus === 'Approved') return 'approved';
    if (entry.newStatus === 'Rejected') return 'rejected';
    if (entry.isAutomated) return 'ai';
    if (entry.newStatus === 'UnderReview') return '';
    return 'pending';
  }

  return (
    <div className="timeline">
      {sorted.map((entry) => (
        <div key={entry.id} className="timeline-item">
          <div className={`timeline-dot ${getDotClass(entry)}`} />
          <div className="timeline-content">
            <div className="timeline-meta">
              <span className="timeline-action">{entry.action}</span>
              <span className="timeline-time">{formatDate(entry.performedAt)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                gap: '6px',
                alignItems: 'center',
                marginTop: '4px',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                By: {entry.performedBy}
              </span>
              {entry.isAutomated && (
                <span
                  className={`badge ${entry.automatedBy === 'AIAgent' ? 'badge-ai' : 'badge-automate'}`}
                >
                  {entry.automatedBy === 'AIAgent' ? (
                    <>
                      <Bot size={10} />
                      AI Agent
                    </>
                  ) : (
                    <>
                      <Workflow size={10} />
                      Power Automate
                    </>
                  )}
                </span>
              )}
              {entry.newStatus && (
                <StatusBadge status={entry.newStatus} size="sm" />
              )}
            </div>
            {entry.notes && (
              <p className="timeline-note">{entry.notes}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Document Status ──────────────────────────────────────────────
function DocumentStatus({ permit }: { permit: PermitApplication }) {
  if (!permit.documents?.length) {
    return (
      <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        No document information available.
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {permit.documents.map((doc) => (
        <div
          key={doc.id}
          className={`doc-item ${doc.isUploaded ? 'uploaded' : 'missing'}`}
        >
          {doc.isUploaded ? (
            <CheckCircle size={14} color="var(--accent-emerald)" style={{ flexShrink: 0 }} />
          ) : (
            <AlertTriangle size={14} color="#fbbf24" style={{ flexShrink: 0 }} />
          )}
          <span style={{ flex: 1 }}>{doc.documentName}</span>
          {doc.isRequired && !doc.isUploaded && (
            <span
              style={{
                fontSize: '0.7rem',
                padding: '2px 6px',
                borderRadius: '999px',
                background: 'rgba(245,158,11,0.1)',
                color: '#fbbf24',
                border: '1px solid rgba(245,158,11,0.2)',
                fontWeight: 600,
              }}
            >
              Required
            </span>
          )}
          {doc.isUploaded && doc.verificationStatus && (
            <span
              style={{
                fontSize: '0.7rem',
                padding: '2px 6px',
                borderRadius: '999px',
                background:
                  doc.verificationStatus === 'Verified'
                    ? 'rgba(16,185,129,0.1)'
                    : 'rgba(245,158,11,0.1)',
                color: doc.verificationStatus === 'Verified' ? 'var(--accent-emerald)' : '#fbbf24',
              }}
            >
              {doc.verificationStatus}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Expanded Permit Detail ───────────────────────────────────────
function PermitDetail({ permit }: { permit: PermitApplication }) {
  const [activeTab, setActiveTab] = useState<'timeline' | 'documents' | 'info'>('info');

  const tabs = [
    { id: 'info' as const, label: 'Details', icon: <FileText size={14} /> },
    { id: 'documents' as const, label: 'Documents', icon: <CheckCircle size={14} /> },
    { id: 'timeline' as const, label: 'Timeline', icon: <Clock size={14} /> },
  ];

  return (
    <div
      style={{
        padding: '24px',
        background: 'rgba(0,0,0,0.2)',
        borderTop: '1px solid var(--glass-border)',
        animation: 'fade-in-up 0.3s ease',
      }}
    >
      {/* Tab bar */}
      <div
        style={{
          display: 'flex',
          gap: '4px',
          marginBottom: '20px',
          background: 'rgba(255,255,255,0.03)',
          padding: '4px',
          borderRadius: '10px',
          border: '1px solid var(--glass-border)',
          width: 'fit-content',
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '7px 14px',
              borderRadius: '7px',
              border: 'none',
              background: activeTab === tab.id ? 'var(--gradient-blue-purple)' : 'transparent',
              color: activeTab === tab.id ? 'white' : 'var(--text-secondary)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              transition: 'all 0.2s',
            }}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'info' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Project Description
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
              {permit.description}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { label: 'Permit #', value: permit.permitNumber, mono: true },
              { label: 'Address', value: permit.projectAddress },
              permit.assignedReviewer
                ? { label: 'Assigned To', value: permit.assignedReviewer }
                : null,
              permit.reviewerNotes
                ? { label: 'Reviewer Notes', value: permit.reviewerNotes }
                : null,
              permit.feeAmount !== undefined
                ? { label: 'Fee', value: `$${permit.feeAmount.toFixed(2)} — ${permit.feeStatus}` }
                : null,
            ]
              .filter(Boolean)
              .map((item) => (
                <div key={item!.label}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    {item!.label}
                  </div>
                  <div
                    className={item!.mono ? 'font-mono' : ''}
                    style={{ fontSize: '0.9rem', fontWeight: 500 }}
                  >
                    {item!.value}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {activeTab === 'documents' && <DocumentStatus permit={permit} />}

      {activeTab === 'timeline' && (
        <>
          {permit.workflowLog && permit.workflowLog.length > 0 ? (
            <WorkflowTimeline entries={permit.workflowLog} />
          ) : (
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              No workflow events recorded yet.
            </p>
          )}
        </>
      )}
    </div>
  );
}

// ─── Permit Result Card (expandable) ─────────────────────────────
function PermitResultCard({ permit }: { permit: PermitApplication }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="glass-card"
      style={{ overflow: 'hidden', cursor: 'default', transition: 'box-shadow 0.2s' }}
    >
      <div
        style={{ padding: '0', cursor: 'pointer' }}
        onClick={() => setExpanded((v) => !v)}
      >
        <div style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
              <StatusBadge status={permit.status} />
              <span
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px',
                }}
              >
                <Hash size={10} />
                <span className="font-mono">{permit.permitNumber}</span>
              </span>
            </div>
            <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '4px' }}>
              {permit.applicantName}
            </div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <span>{permit.permitType.replace(/([A-Z])/g, ' $1').trim()} Permit</span>
              {permit.projectAddress && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                  <MapPin size={11} />
                  {permit.projectAddress}
                </span>
              )}
            </div>
          </div>
          <div style={{ color: 'var(--text-muted)', transition: 'transform 0.2s', transform: expanded ? 'rotate(180deg)' : 'none' }}>
            <ChevronDown size={18} />
          </div>
        </div>
      </div>

      {expanded && <PermitDetail permit={permit} />}
    </div>
  );
}

// ─── Status Filter Pills ──────────────────────────────────────────
const STATUS_FILTERS: { value: PermitStatus | 'All'; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Submitted', label: 'Submitted' },
  { value: 'UnderReview', label: 'Under Review' },
  { value: 'PendingDocuments', label: 'Pending Docs' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Rejected', label: 'Rejected' },
];

// ─── Main Page ────────────────────────────────────────────────────
export default function CheckStatusPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('id') ?? searchParams.get('q') ?? '';

  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<PermitStatus | 'All'>('All');
  const [results, setResults] = useState<PermitApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewAll, setViewAll] = useState(false);
  const [allPermits, setAllPermits] = useState<PermitApplication[]>([]);
  const [allLoading, setAllLoading] = useState(false);

  const handleSearch = useCallback(
    async (q: string) => {
      if (!q.trim()) return;
      setLoading(true);
      setError(null);
      setSearched(true);
      setViewAll(false);
      try {
        const data = await searchPermits(q.trim());
        setResults(data);
        setSearchParams({ q: q.trim() }, { replace: true });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed. Please try again.');
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [setSearchParams]
  );

  // Auto-search on mount if initial query
  useEffect(() => {
    if (initialQuery) {
      handleSearch(initialQuery);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadAll = async () => {
    setAllLoading(true);
    try {
      const res = await getPermits({ pageSize: 50 });
      setAllPermits(res.data ?? []);
      setViewAll(true);
    } catch {
      setError('Failed to load all permits.');
    } finally {
      setAllLoading(false);
    }
  };

  const filteredResults = (viewAll ? allPermits : results).filter(
    (p) => statusFilter === 'All' || p.status === statusFilter
  );

  return (
    <div className="page" style={{ background: 'var(--bg-primary)', minHeight: '100vh' }}>
      {/* Background */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at 70% 10%, rgba(16,185,129,0.05) 0%, transparent 50%)',
        }}
      />

      <div className="container" style={{ paddingTop: '48px', paddingBottom: '80px', position: 'relative', zIndex: 1 }}>
        {/* Page header */}
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <span className="section-eyebrow">Application Tracking</span>
          <h1
            style={{
              fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
              fontWeight: 800,
              marginTop: '12px',
              marginBottom: '12px',
            }}
          >
            Check Your <span className="gradient-text-emerald">Permit Status</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: '520px', margin: '0 auto' }}>
            Search by permit ID, applicant name, or email to view your application status and history.
          </p>
        </div>

        {/* Search Bar */}
        <div style={{ maxWidth: '640px', margin: '0 auto 40px' }}>
          <div
            style={{
              display: 'flex',
              gap: '0',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--glass-border)',
              borderRadius: '14px',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-md)',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
            onFocus={() => {}}
          >
            <div
              style={{
                padding: '14px 16px',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Search size={20} />
            </div>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(query)}
              placeholder="Enter permit ID, applicant name, or email…"
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '1rem',
                fontFamily: 'Inter, sans-serif',
                padding: '14px 0',
              }}
            />
            {query && (
              <button
                onClick={() => { setQuery(''); setSearched(false); setResults([]); }}
                style={{
                  padding: '14px 12px',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            )}
            <button
              className="btn btn-primary"
              onClick={() => handleSearch(query)}
              disabled={loading || !query.trim()}
              style={{
                borderRadius: '0 13px 13px 0',
                padding: '14px 24px',
              }}
            >
              {loading ? (
                <Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} />
              ) : (
                'Search'
              )}
            </button>
          </div>

          {/* Quick links */}
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '12px' }}>
            <button
              onClick={loadAll}
              disabled={allLoading}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-blue)',
                cursor: 'pointer',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 8px',
              }}
            >
              {allLoading ? (
                <Loader2 size={13} style={{ animation: 'spin 0.8s linear infinite' }} />
              ) : (
                <LinkIcon size={13} />
              )}
              View All Permits
            </button>
          </div>
        </div>

        {/* Status filters */}
        {(searched || viewAll) && !loading && (
          <div
            style={{
              display: 'flex',
              gap: '8px',
              justifyContent: 'center',
              flexWrap: 'wrap',
              marginBottom: '24px',
            }}
          >
            <SlidersHorizontal size={14} color="var(--text-muted)" style={{ alignSelf: 'center' }} />
            {STATUS_FILTERS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setStatusFilter(value as PermitStatus | 'All')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: '1px solid',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  transition: 'all 0.2s',
                  background: statusFilter === value ? 'var(--gradient-blue-purple)' : 'rgba(255,255,255,0.04)',
                  borderColor: statusFilter === value ? 'transparent' : 'var(--glass-border)',
                  color: statusFilter === value ? 'white' : 'var(--text-secondary)',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {(loading || allLoading) && <LoadingSpinner message="Searching permits…" />}

        {/* Error */}
        {error && (
          <div className="callout callout-error" style={{ maxWidth: '640px', margin: '0 auto 24px' }}>
            <AlertTriangle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Results */}
        {!loading && !allLoading && (searched || viewAll) && (
          <>
            {filteredResults.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 24px' }}>
                <Search size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px', display: 'block', opacity: 0.3 }} />
                <h3 style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}>
                  No permits found
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {query
                    ? `No results for "${query}". Try a different search term.`
                    : 'No permits match the selected filter.'}
                </p>
                <Link
                  to="/submit"
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: '20px', textDecoration: 'none', display: 'inline-flex' }}
                >
                  Submit a New Permit
                </Link>
              </div>
            ) : (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '16px',
                  }}
                >
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    Showing <strong style={{ color: 'var(--text-primary)' }}>{filteredResults.length}</strong>{' '}
                    {viewAll ? 'total' : 'matching'} permit{filteredResults.length !== 1 ? 's' : ''}
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {filteredResults.map((permit) => (
                    <PermitResultCard key={permit.id} permit={permit} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Initial empty state */}
        {!searched && !viewAll && !loading && (
          <div style={{ textAlign: 'center', padding: '60px 24px' }}>
            <div
              className="glass-card"
              style={{
                display: 'inline-block',
                padding: '48px 64px',
                maxWidth: '500px',
              }}
            >
              <FileText size={48} color="var(--accent-blue)" style={{ margin: '0 auto 20px', display: 'block', opacity: 0.5 }} />
              <h3 style={{ marginBottom: '10px' }}>Track Your Application</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', lineHeight: 1.7, marginBottom: '24px' }}>
                Enter your permit number or name above to check the current status of your application.
              </p>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/submit" className="btn btn-primary btn-sm" style={{ textDecoration: 'none' }}>
                  Submit New Permit
                </Link>
                <button className="btn btn-secondary btn-sm" onClick={loadAll}>
                  Browse All
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
