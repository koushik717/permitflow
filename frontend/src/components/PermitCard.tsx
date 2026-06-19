import React from 'react';
import { MapPin, Calendar, User, Building2, ArrowRight, Hash } from 'lucide-react';
import type { PermitApplication } from '../types';
import StatusBadge from './StatusBadge';

interface PermitCardProps {
  permit: PermitApplication;
  onClick?: (permit: PermitApplication) => void;
  compact?: boolean;
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function formatPermitType(type: string): string {
  return type.replace(/([A-Z])/g, ' $1').trim();
}

const PERMIT_TYPE_COLORS: Record<string, string> = {
  Building: '#3b82f6',
  Grading: '#10b981',
  Encroachment: '#f59e0b',
  SpecialEvent: '#a78bfa',
  FireSafety: '#f43f5e',
  Demolition: '#6b7280',
  Electrical: '#fbbf24',
  Plumbing: '#06b6d4',
  Mechanical: '#8b5cf6',
  SignPermit: '#ec4899',
};

const PermitCard: React.FC<PermitCardProps> = ({ permit, onClick, compact = false }) => {
  const accentColor = PERMIT_TYPE_COLORS[permit.permitType] || '#3b82f6';

  return (
    <div
      className="glass-card"
      onClick={() => onClick?.(permit)}
      style={{
        padding: compact ? '16px' : '24px',
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top accent line */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '2px',
          background: `linear-gradient(90deg, ${accentColor}, transparent)`,
        }}
      />

      {/* Header row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 10px',
              borderRadius: '999px',
              background: `${accentColor}20`,
              border: `1px solid ${accentColor}40`,
              color: accentColor,
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            {formatPermitType(permit.permitType)}
          </span>
          {permit.priority && permit.priority !== 'Normal' && (
            <span
              style={{
                padding: '3px 10px',
                borderRadius: '999px',
                background:
                  permit.priority === 'Urgent'
                    ? 'rgba(244,63,94,0.15)'
                    : permit.priority === 'High'
                    ? 'rgba(245,158,11,0.15)'
                    : 'rgba(59,130,246,0.15)',
                color:
                  permit.priority === 'Urgent'
                    ? '#fb7185'
                    : permit.priority === 'High'
                    ? '#fbbf24'
                    : '#60a5fa',
                fontSize: '0.7rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              {permit.priority}
            </span>
          )}
        </div>
        <StatusBadge status={permit.status} />
      </div>

      {/* Permit Number */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          marginBottom: '8px',
          color: 'var(--text-muted)',
          fontSize: '0.8rem',
        }}
      >
        <Hash size={12} />
        <span className="font-mono">{permit.permitNumber}</span>
      </div>

      {/* Applicant Name */}
      <h3
        style={{
          fontSize: compact ? '1rem' : '1.125rem',
          fontWeight: 700,
          marginBottom: '4px',
          color: 'var(--text-primary)',
        }}
      >
        {permit.applicantName}
      </h3>

      {!compact && (
        <p
          style={{
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
            marginBottom: '16px',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {permit.description}
        </p>
      )}

      {/* Meta info */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          marginTop: compact ? '8px' : '16px',
          paddingTop: compact ? '8px' : '16px',
          borderTop: '1px solid var(--glass-border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
          }}
        >
          <User size={12} />
          <span>{permit.applicantEmail}</span>
        </div>

        {permit.projectAddress && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
              flex: 1,
              minWidth: 0,
            }}
          >
            <MapPin size={12} style={{ flexShrink: 0 }} />
            <span className="truncate">{permit.projectAddress}</span>
          </div>
        )}

        {permit.organizationName && !compact && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
            }}
          >
            <Building2 size={12} />
            <span>{permit.organizationName}</span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            marginLeft: 'auto',
          }}
        >
          <Calendar size={12} />
          <span>{formatDate(permit.submittedAt)}</span>
        </div>
      </div>

      {/* Assigned reviewer */}
      {permit.assignedReviewer && !compact && (
        <div
          style={{
            marginTop: '12px',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: 'var(--accent-emerald)',
              display: 'inline-block',
              boxShadow: '0 0 6px rgba(16,185,129,0.6)',
            }}
          />
          Assigned to: <strong style={{ color: 'var(--text-secondary)' }}>{permit.assignedReviewer}</strong>
        </div>
      )}

      {/* Arrow if clickable */}
      {onClick && (
        <div
          style={{
            position: 'absolute',
            right: '20px',
            bottom: '20px',
            color: 'var(--text-muted)',
            transition: 'all 200ms',
          }}
        >
          <ArrowRight size={16} />
        </div>
      )}
    </div>
  );
};

export default PermitCard;
