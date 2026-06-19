import React from 'react';
import {
  CheckCircle,
  Clock,
  FileText,
  XCircle,
  Pause,
  AlertTriangle,
  TimerOff,
} from 'lucide-react';
import type { PermitStatus } from '../types';

interface StatusBadgeProps {
  status: PermitStatus;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

const STATUS_CONFIG: Record<
  PermitStatus,
  { label: string; className: string; Icon: React.ElementType }
> = {
  Submitted: {
    label: 'Submitted',
    className: 'badge badge-submitted',
    Icon: FileText,
  },
  UnderReview: {
    label: 'Under Review',
    className: 'badge badge-under-review',
    Icon: Clock,
  },
  PendingDocuments: {
    label: 'Pending Docs',
    className: 'badge badge-pending-documents',
    Icon: AlertTriangle,
  },
  Approved: {
    label: 'Approved',
    className: 'badge badge-approved',
    Icon: CheckCircle,
  },
  Rejected: {
    label: 'Rejected',
    className: 'badge badge-rejected',
    Icon: XCircle,
  },
  OnHold: {
    label: 'On Hold',
    className: 'badge badge-on-hold',
    Icon: Pause,
  },
  Expired: {
    label: 'Expired',
    className: 'badge badge-expired',
    Icon: TimerOff,
  },
};

const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  showIcon = true,
}) => {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    className: 'badge',
    Icon: FileText,
  };

  const { label, className, Icon } = config;

  const iconSize = size === 'sm' ? 10 : size === 'lg' ? 14 : 12;

  const style: React.CSSProperties =
    size === 'sm'
      ? { fontSize: '0.65rem', padding: '2px 8px' }
      : size === 'lg'
      ? { fontSize: '0.875rem', padding: '6px 16px' }
      : {};

  return (
    <span className={className} style={style}>
      {showIcon && <Icon size={iconSize} />}
      {label}
    </span>
  );
};

export default StatusBadge;
