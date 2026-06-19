import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  User,
  Mail,
  Phone,
  Building2,
  FileText,
  MapPin,
  Calendar,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  ClipboardList,
  Loader2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import StepIndicator from '../components/StepIndicator';
import { classifyPermit, runIntake } from '../api/aiAgent';
import { createPermit } from '../api/permits';
import type {
  SubmitFormStep1,
  SubmitFormStep2,
  PermitType,
  ClassifyResponse,
  IntakeResponse,
} from '../types';
import { PERMIT_TYPE_DOCUMENTS } from '../types';

// ─── Constants ────────────────────────────────────────────────────
const STEPS = [
  { label: 'Applicant Info', description: 'Who you are' },
  { label: 'Permit Details', description: 'What you need' },
  { label: 'Review & Submit', description: 'Confirm & go' },
];

const PERMIT_TYPES: { value: PermitType; label: string; desc: string }[] = [
  { value: 'Building', label: 'Building Permit', desc: 'New construction, additions, remodels' },
  { value: 'Grading', label: 'Grading Permit', desc: 'Earthwork, excavation, grading' },
  { value: 'Encroachment', label: 'Encroachment Permit', desc: 'Work within public right-of-way' },
  { value: 'SpecialEvent', label: 'Special Event Permit', desc: 'Public gatherings and events' },
  { value: 'FireSafety', label: 'Fire Safety Permit', desc: 'Fire suppression, alarm systems' },
  { value: 'Demolition', label: 'Demolition Permit', desc: 'Structure removal or partial demo' },
  { value: 'Electrical', label: 'Electrical Permit', desc: 'Electrical work and upgrades' },
  { value: 'Plumbing', label: 'Plumbing Permit', desc: 'Plumbing installations and repairs' },
  { value: 'Mechanical', label: 'Mechanical Permit', desc: 'HVAC, ventilation systems' },
  { value: 'SignPermit', label: 'Sign Permit', desc: 'Business signs and displays' },
];

// ─── AI Suggestion Card ───────────────────────────────────────────
interface AiSuggestionCardProps {
  result: ClassifyResponse;
  onAccept: (type: PermitType) => void;
}

function AiSuggestionCard({ result, onAccept }: AiSuggestionCardProps) {
  const confidenceColor =
    result.confidence >= 0.8
      ? 'var(--accent-emerald)'
      : result.confidence >= 0.6
      ? 'var(--accent-amber)'
      : 'var(--accent-rose)';

  return (
    <div
      style={{
        marginTop: '16px',
        padding: '20px',
        background: 'linear-gradient(135deg, rgba(124,58,237,0.1) 0%, rgba(59,130,246,0.08) 100%)',
        border: '1px solid rgba(124,58,237,0.25)',
        borderRadius: '12px',
        animation: 'scale-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <div
          style={{
            padding: '4px 8px',
            background: 'rgba(124,58,237,0.2)',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <Sparkles size={12} color="var(--accent-purple-light)" />
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-purple-light)', letterSpacing: '0.05em' }}>
            AI ANALYSIS
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: 'auto' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Confidence:</span>
          <span style={{ fontSize: '0.875rem', fontWeight: 700, color: confidenceColor }}>
            {Math.round(result.confidence * 100)}%
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
            Suggested Permit Type
          </div>
          <div style={{ fontWeight: 700, color: 'var(--accent-purple-light)' }}>
            {PERMIT_TYPES.find((t) => t.value === result.suggestedType)?.label ?? result.suggestedType}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
            Est. Processing Time
          </div>
          <div style={{ fontWeight: 700, color: 'var(--accent-blue-light)' }}>
            ~{result.estimatedProcessingDays} business days
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
          AI Reasoning
        </div>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          {result.reasoning}
        </p>
      </div>

      {result.additionalNotes && (
        <div
          style={{
            padding: '10px 14px',
            background: 'rgba(245,158,11,0.08)',
            border: '1px solid rgba(245,158,11,0.2)',
            borderRadius: '8px',
            fontSize: '0.8125rem',
            color: '#fbbf24',
            marginBottom: '16px',
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
          }}
        >
          <AlertCircle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
          {result.additionalNotes}
        </div>
      )}

      <button
        className="btn btn-primary btn-sm"
        onClick={() => onAccept(result.suggestedType)}
        style={{ width: '100%' }}
      >
        <CheckCircle size={15} />
        Accept AI Suggestion
      </button>
    </div>
  );
}

// ─── Step 1: Applicant Info ───────────────────────────────────────
interface Step1Props {
  onNext: (data: SubmitFormStep1) => void;
  defaults?: Partial<SubmitFormStep1>;
}

function Step1Form({ onNext, defaults }: Step1Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SubmitFormStep1>({ defaultValues: defaults });

  return (
    <form onSubmit={handleSubmit(onNext)}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Applicant Name */}
        <div className="form-group" style={{ gridColumn: '1 / -1' }}>
          <label className="form-label required">
            <User size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
            Full Name / Organization Contact
          </label>
          <input
            className={`form-input ${errors.applicantName ? 'error' : ''}`}
            placeholder="Jane Smith"
            {...register('applicantName', {
              required: 'Full name is required',
              minLength: { value: 2, message: 'Name must be at least 2 characters' },
            })}
          />
          {errors.applicantName && (
            <span className="form-error">
              <AlertCircle size={12} />
              {errors.applicantName.message}
            </span>
          )}
        </div>

        {/* Email */}
        <div className="form-group">
          <label className="form-label required">
            <Mail size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
            Email Address
          </label>
          <input
            className={`form-input ${errors.applicantEmail ? 'error' : ''}`}
            type="email"
            placeholder="jane@example.com"
            {...register('applicantEmail', {
              required: 'Email is required',
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Enter a valid email address',
              },
            })}
          />
          {errors.applicantEmail && (
            <span className="form-error">
              <AlertCircle size={12} />
              {errors.applicantEmail.message}
            </span>
          )}
        </div>

        {/* Phone */}
        <div className="form-group">
          <label className="form-label">
            <Phone size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
            Phone Number
          </label>
          <input
            className="form-input"
            type="tel"
            placeholder="(555) 123-4567"
            {...register('applicantPhone')}
          />
        </div>

        {/* Organization */}
        <div className="form-group" style={{ gridColumn: '1 / -1' }}>
          <label className="form-label">
            <Building2 size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
            Organization / Company Name
          </label>
          <input
            className="form-input"
            placeholder="Acme Construction LLC (optional)"
            {...register('organizationName')}
          />
          <span className="form-hint">Leave blank if applying as an individual</span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '32px' }}>
        <button type="submit" className="btn btn-primary">
          Continue
          <ChevronRight size={18} />
        </button>
      </div>
    </form>
  );
}

// ─── Step 2: Permit Details ───────────────────────────────────────
interface Step2Props {
  onNext: (data: SubmitFormStep2) => void;
  onBack: () => void;
  defaults?: Partial<SubmitFormStep2>;
}

function Step2Form({ onNext, onBack, defaults }: Step2Props) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SubmitFormStep2>({ defaultValues: defaults });

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<ClassifyResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const description = watch('description');

  const handleAiAnalyze = async () => {
    if (!description?.trim()) {
      setAiError('Please enter a description first.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    try {
      const result = await classifyPermit({ description });
      setAiResult(result);
    } catch {
      setAiError('AI analysis unavailable. Please select permit type manually.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAcceptAi = (type: PermitType) => {
    setValue('permitType', type);
    setAiResult(null);
  };

  return (
    <form onSubmit={handleSubmit(onNext)}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Permit Type */}
        <div className="form-group">
          <label className="form-label required">
            <ClipboardList size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
            Permit Type
          </label>
          <select
            className={`form-select ${errors.permitType ? 'error' : ''}`}
            {...register('permitType', { required: 'Please select a permit type' })}
          >
            <option value="">Select permit type…</option>
            {PERMIT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label} — {t.desc}
              </option>
            ))}
          </select>
          {errors.permitType && (
            <span className="form-error">
              <AlertCircle size={12} />
              {errors.permitType.message}
            </span>
          )}
        </div>

        {/* Description */}
        <div className="form-group">
          <label className="form-label required">
            <FileText size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
            Project Description
          </label>
          <textarea
            className={`form-textarea ${errors.description ? 'error' : ''}`}
            rows={5}
            placeholder="Describe your project in detail. E.g., 'Constructing a 2,400 sq ft single-story addition to an existing residential dwelling at 123 Main St, including new foundation, framing, electrical, and plumbing.'"
            {...register('description', {
              required: 'Description is required',
              minLength: { value: 30, message: 'Please provide at least 30 characters of detail' },
            })}
          />
          {errors.description && (
            <span className="form-error">
              <AlertCircle size={12} />
              {errors.description.message}
            </span>
          )}

          {/* AI Analyze button */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '8px', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleAiAnalyze}
              disabled={aiLoading || !description?.trim()}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              {aiLoading ? (
                <>
                  <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                  Analyzing…
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  AI Analyze Description
                </>
              )}
            </button>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Let our AI suggest the correct permit type
            </span>
          </div>

          {aiError && (
            <div className="callout callout-warning" style={{ marginTop: '12px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span style={{ fontSize: '0.875rem' }}>{aiError}</span>
            </div>
          )}

          {aiResult && (
            <AiSuggestionCard result={aiResult} onAccept={handleAcceptAi} />
          )}
        </div>

        {/* Address + Date row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label required">
              <MapPin size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
              Project Address
            </label>
            <input
              className={`form-input ${errors.projectAddress ? 'error' : ''}`}
              placeholder="123 Main Street, Cityville, CA 90210"
              {...register('projectAddress', { required: 'Project address is required' })}
            />
            {errors.projectAddress && (
              <span className="form-error">
                <AlertCircle size={12} />
                {errors.projectAddress.message}
              </span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">
              <Calendar size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
              Expected Start Date
            </label>
            <input
              className="form-input"
              type="date"
              min={new Date().toISOString().split('T')[0]}
              style={{ colorScheme: 'dark' }}
              {...register('expectedStartDate')}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '32px' }}>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <ChevronLeft size={18} />
          Back
        </button>
        <button type="submit" className="btn btn-primary">
          Review Application
          <ChevronRight size={18} />
        </button>
      </div>
    </form>
  );
}

// ─── Step 3: Review & Submit ──────────────────────────────────────
interface Step3Props {
  step1: SubmitFormStep1;
  step2: SubmitFormStep2;
  onBack: () => void;
  onSubmitSuccess: (response: { permitId: string; permitNumber: string }) => void;
}

function Step3Review({ step1, step2, onBack, onSubmitSuccess }: Step3Props) {
  const [checkedDocs, setCheckedDocs] = useState<Set<string>>(new Set());
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [useAiPath, setUseAiPath] = useState(true);

  const requiredDocs =
    step2.permitType ? PERMIT_TYPE_DOCUMENTS[step2.permitType as PermitType] ?? [] : [];

  const toggleDoc = (doc: string) => {
    setCheckedDocs((prev) => {
      const next = new Set(prev);
      if (next.has(doc)) next.delete(doc);
      else next.add(doc);
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!agreedToTerms) {
      setSubmitError('Please agree to the terms and conditions.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);

    try {
      if (useAiPath) {
        const result = await runIntake({
          applicantName: step1.applicantName,
          applicantEmail: step1.applicantEmail,
          applicantPhone: step1.applicantPhone,
          organizationName: step1.organizationName,
          description: step2.description,
          projectAddress: step2.projectAddress,
          expectedStartDate: step2.expectedStartDate,
          permitType: step2.permitType as PermitType,
        });
        onSubmitSuccess({ permitId: result.permitId, permitNumber: result.permitNumber });
      } else {
        const result = await createPermit({
          applicantName: step1.applicantName,
          applicantEmail: step1.applicantEmail,
          applicantPhone: step1.applicantPhone,
          organizationName: step1.organizationName,
          permitType: step2.permitType as PermitType,
          description: step2.description,
          projectAddress: step2.projectAddress,
          expectedStartDate: step2.expectedStartDate,
        });
        onSubmitSuccess({ permitId: result.id, permitNumber: result.permitNumber });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Submission failed. Please try again.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const permitTypeLabel =
    PERMIT_TYPES.find((t) => t.value === step2.permitType)?.label ?? step2.permitType;

  return (
    <div>
      {/* Summary grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '24px',
          marginBottom: '24px',
        }}
      >
        {/* Applicant section */}
        <div
          className="glass-card"
          style={{ padding: '20px', borderTop: '2px solid var(--accent-blue)' }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--accent-blue)',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <User size={12} />
            Applicant Information
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { label: 'Name', value: step1.applicantName },
              { label: 'Email', value: step1.applicantEmail },
              step1.applicantPhone ? { label: 'Phone', value: step1.applicantPhone } : null,
              step1.organizationName ? { label: 'Organization', value: step1.organizationName } : null,
            ]
              .filter(Boolean)
              .map((item) => (
                <div key={item!.label}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    {item!.label}
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 500 }}>{item!.value}</div>
                </div>
              ))}
          </div>
        </div>

        {/* Permit section */}
        <div
          className="glass-card"
          style={{ padding: '20px', borderTop: '2px solid var(--accent-purple)' }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--accent-purple-light)',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <ClipboardList size={12} />
            Permit Details
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { label: 'Permit Type', value: permitTypeLabel },
              { label: 'Project Address', value: step2.projectAddress },
              step2.expectedStartDate ? { label: 'Start Date', value: step2.expectedStartDate } : null,
            ]
              .filter(Boolean)
              .map((item) => (
                <div key={item!.label}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    {item!.label}
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 500 }}>{item!.value}</div>
                </div>
              ))}
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px' }}>
                Description
              </div>
              <div
                style={{
                  fontSize: '0.875rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.6,
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {step2.description}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Document Checklist */}
      {requiredDocs.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <div
            style={{
              fontSize: '0.9rem',
              fontWeight: 600,
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <ClipboardList size={16} color="var(--accent-amber)" />
            Required Documents Checklist
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>
              ({checkedDocs.size}/{requiredDocs.length} ready)
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {requiredDocs.map((doc) => (
              <label
                key={doc}
                className="form-checkbox"
                style={{
                  padding: '10px 14px',
                  background: checkedDocs.has(doc) ? 'rgba(16,185,129,0.05)' : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${checkedDocs.has(doc) ? 'rgba(16,185,129,0.2)' : 'var(--glass-border)'}`,
                  borderRadius: '8px',
                  transition: 'all 0.2s',
                }}
              >
                <input
                  type="checkbox"
                  checked={checkedDocs.has(doc)}
                  onChange={() => toggleDoc(doc)}
                />
                <span style={{ fontSize: '0.875rem' }}>{doc}</span>
                {checkedDocs.has(doc) && (
                  <CheckCircle size={14} color="var(--accent-emerald)" style={{ marginLeft: 'auto' }} />
                )}
              </label>
            ))}
          </div>
          {checkedDocs.size < requiredDocs.length && (
            <div className="callout callout-warning" style={{ marginTop: '12px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.875rem' }}>
                You have {requiredDocs.length - checkedDocs.size} unchecked document(s). You can still
                submit, but your permit may be put on hold pending documents.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Submission path toggle */}
      <div
        style={{
          padding: '16px',
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid var(--glass-border)',
          borderRadius: '10px',
          marginBottom: '20px',
        }}
      >
        <div style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '10px' }}>
          Submission Method
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <label
            style={{
              flex: 1,
              display: 'flex',
              gap: '10px',
              alignItems: 'flex-start',
              cursor: 'pointer',
              padding: '12px',
              borderRadius: '8px',
              border: `1px solid ${useAiPath ? 'rgba(124,58,237,0.4)' : 'var(--glass-border)'}`,
              background: useAiPath ? 'rgba(124,58,237,0.08)' : 'transparent',
              transition: 'all 0.2s',
            }}
          >
            <input type="radio" checked={useAiPath} onChange={() => setUseAiPath(true)} style={{ marginTop: '2px' }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.875rem', display: 'flex', gap: '6px', alignItems: 'center' }}>
                <Sparkles size={13} color="var(--accent-purple-light)" />
                AI-Assisted Intake
                <span style={{ fontSize: '0.7rem', color: 'var(--accent-purple-light)', background: 'rgba(124,58,237,0.15)', padding: '2px 6px', borderRadius: '999px' }}>
                  Recommended
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                AI classifies and validates before submission
              </div>
            </div>
          </label>

          <label
            style={{
              flex: 1,
              display: 'flex',
              gap: '10px',
              alignItems: 'flex-start',
              cursor: 'pointer',
              padding: '12px',
              borderRadius: '8px',
              border: `1px solid ${!useAiPath ? 'rgba(59,130,246,0.4)' : 'var(--glass-border)'}`,
              background: !useAiPath ? 'rgba(59,130,246,0.08)' : 'transparent',
              transition: 'all 0.2s',
            }}
          >
            <input type="radio" checked={!useAiPath} onChange={() => setUseAiPath(false)} style={{ marginTop: '2px' }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>Direct Submission</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Submit directly to the permit queue
              </div>
            </div>
          </label>
        </div>
      </div>

      {/* Terms */}
      <label className="form-checkbox" style={{ marginBottom: '24px' }}>
        <input type="checkbox" checked={agreedToTerms} onChange={(e) => setAgreedToTerms(e.target.checked)} />
        <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          I certify that all information provided is accurate and I agree to the{' '}
          <a href="#" style={{ color: 'var(--accent-blue)' }}>Terms & Conditions</a>. I understand
          that submitting false information may result in permit denial or legal penalties.
        </span>
      </label>

      {submitError && (
        <div className="callout callout-error" style={{ marginBottom: '20px' }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{submitError}</span>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button type="button" className="btn btn-secondary" onClick={onBack} disabled={submitting}>
          <ChevronLeft size={18} />
          Back
        </button>
        <button
          className="btn btn-primary btn-lg"
          onClick={handleSubmit}
          disabled={submitting || !agreedToTerms}
        >
          {submitting ? (
            <>
              <Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} />
              Submitting…
            </>
          ) : (
            <>
              <CheckCircle size={18} />
              Submit Permit Application
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// ─── Success State ────────────────────────────────────────────────
function SuccessState({ permitId, permitNumber }: { permitId: string; permitNumber: string }) {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '48px 32px',
        animation: 'scale-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}
    >
      {/* Success animation */}
      <div className="success-checkmark">
        <CheckCircle size={40} color="var(--accent-emerald)" />
      </div>

      <h2
        style={{
          fontSize: '1.75rem',
          fontWeight: 800,
          marginBottom: '12px',
          color: 'var(--text-primary)',
        }}
      >
        Application Submitted!
      </h2>

      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', maxWidth: '480px', margin: '0 auto 32px' }}>
        Your permit application has been received and is being processed. You'll receive an email
        confirmation shortly.
      </p>

      {/* Permit ID card */}
      <div
        className="glass-card"
        style={{
          display: 'inline-block',
          padding: '24px 40px',
          marginBottom: '32px',
          background: 'rgba(16,185,129,0.05)',
          border: '1px solid rgba(16,185,129,0.2)',
        }}
      >
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Permit Number
        </div>
        <div
          className="font-mono"
          style={{
            fontSize: '1.5rem',
            fontWeight: 800,
            color: 'var(--accent-emerald)',
            letterSpacing: '0.05em',
          }}
        >
          {permitNumber || permitId}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link
          to={`/status?id=${permitId}`}
          className="btn btn-emerald"
          style={{ textDecoration: 'none' }}
        >
          <Eye size={18} />
          Track Application
          <ExternalLink size={15} />
        </Link>
        <button
          className="btn btn-secondary"
          onClick={() => window.location.reload()}
        >
          Submit Another
        </button>
      </div>
    </div>
  );
}

// Needed for SuccessState
import { Eye } from 'lucide-react';

// ─── Main Page ────────────────────────────────────────────────────
export default function SubmitPermitPage() {
  const [step, setStep] = useState(0);
  const [step1Data, setStep1Data] = useState<SubmitFormStep1 | null>(null);
  const [step2Data, setStep2Data] = useState<SubmitFormStep2 | null>(null);
  const [successData, setSuccessData] = useState<{ permitId: string; permitNumber: string } | null>(null);

  const handleStep1 = (data: SubmitFormStep1) => {
    setStep1Data(data);
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStep2 = (data: SubmitFormStep2) => {
    setStep2Data(data);
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="page" style={{ background: 'var(--bg-primary)', minHeight: '100vh' }}>
      {/* Background */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse at 20% 20%, rgba(59,130,246,0.06) 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, rgba(124,58,237,0.06) 0%, transparent 60%)',
        }}
      />

      <div className="container-sm" style={{ padding: '48px 24px 80px', position: 'relative', zIndex: 1 }}>
        {/* Header */}
        {!successData && (
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <span className="section-eyebrow">New Application</span>
            <h1
              style={{
                fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
                fontWeight: 800,
                marginTop: '12px',
                marginBottom: '12px',
              }}
            >
              Submit a <span className="gradient-text">Permit Application</span>
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
              Complete the form below. Our AI will automatically classify and route your application.
            </p>
          </div>
        )}

        {/* Form card */}
        <div
          className="glass-card"
          style={{ padding: '40px', position: 'relative', overflow: 'hidden' }}
        >
          {/* Top border gradient */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '3px',
              background: 'linear-gradient(90deg, var(--accent-blue), var(--accent-purple), var(--accent-emerald))',
              backgroundSize: '200% 100%',
              animation: 'shimmer 3s ease infinite',
            }}
          />

          {successData ? (
            <SuccessState {...successData} />
          ) : (
            <>
              <StepIndicator steps={STEPS} currentStep={step} />

              <div style={{ animation: 'fade-in-up 0.4s ease' }}>
                {step === 0 && (
                  <Step1Form
                    onNext={handleStep1}
                    defaults={step1Data ?? undefined}
                  />
                )}
                {step === 1 && (
                  <Step2Form
                    onNext={handleStep2}
                    onBack={() => setStep(0)}
                    defaults={step2Data ?? undefined}
                  />
                )}
                {step === 2 && step1Data && step2Data && (
                  <Step3Review
                    step1={step1Data}
                    step2={step2Data}
                    onBack={() => setStep(1)}
                    onSubmitSuccess={setSuccessData}
                  />
                )}
              </div>
            </>
          )}
        </div>

        {/* Help text */}
        {!successData && (
          <div
            style={{
              textAlign: 'center',
              marginTop: '24px',
              fontSize: '0.875rem',
              color: 'var(--text-muted)',
            }}
          >
            Need help? Contact the permit office at{' '}
            <a href="tel:+15551234567" style={{ color: 'var(--accent-blue)' }}>
              (555) 123-4567
            </a>{' '}
            or{' '}
            <a href="mailto:permits@city.gov" style={{ color: 'var(--accent-blue)' }}>
              permits@city.gov
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
