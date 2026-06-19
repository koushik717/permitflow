// PermitFlow — TypeScript Types & Interfaces

// ─── Enums ───────────────────────────────────────────────────────

export type PermitStatus =
  | 'Submitted'
  | 'UnderReview'
  | 'PendingDocuments'
  | 'Approved'
  | 'Rejected'
  | 'OnHold'
  | 'Expired';

export type PermitType =
  | 'Building'
  | 'Grading'
  | 'Encroachment'
  | 'SpecialEvent'
  | 'FireSafety'
  | 'Demolition'
  | 'Electrical'
  | 'Plumbing'
  | 'Mechanical'
  | 'SignPermit';

// ─── Core Models ─────────────────────────────────────────────────

export interface PermitApplication {
  id: string;
  permitNumber: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  organizationName?: string;
  permitType: PermitType;
  description: string;
  projectAddress: string;
  expectedStartDate?: string;
  status: PermitStatus;
  submittedAt: string;
  updatedAt: string;
  assignedReviewer?: string;
  reviewerNotes?: string;
  estimatedCompletionDate?: string;
  documents?: PermitDocument[];
  workflowLog?: WorkflowLogEntry[];
  aiClassification?: AiClassification;
  departmentId?: string;
  priority?: 'Low' | 'Normal' | 'High' | 'Urgent';
  feeAmount?: number;
  feeStatus?: 'Pending' | 'Paid' | 'Waived';
}

export interface PermitDocument {
  id: string;
  permitId: string;
  documentName: string;
  documentType: string;
  fileUrl?: string;
  fileSize?: number;
  uploadedAt?: string;
  uploadedBy?: string;
  isUploaded: boolean;
  isRequired: boolean;
  verificationStatus?: 'Pending' | 'Verified' | 'Rejected';
}

export interface WorkflowLogEntry {
  id: string;
  permitId: string;
  action: string;
  performedBy: string;
  performedAt: string;
  previousStatus?: PermitStatus;
  newStatus?: PermitStatus;
  notes?: string;
  isAutomated: boolean;
  automatedBy?: 'PowerAutomate' | 'AIAgent' | 'System';
  metadata?: Record<string, unknown>;
}

export interface AiClassification {
  suggestedType: PermitType;
  confidence: number;
  reasoning: string;
  requiredDocuments: string[];
  estimatedProcessingDays: number;
  riskLevel?: 'Low' | 'Medium' | 'High';
  additionalNotes?: string;
}

export interface DepartmentAsset {
  id: string;
  name: string;
  code: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  activePermits?: number;
}

// ─── Report / Analytics ──────────────────────────────────────────

export interface ReportSummary {
  totalPermits: number;
  submittedCount: number;
  underReviewCount: number;
  approvedCount: number;
  rejectedCount: number;
  pendingDocumentsCount: number;
  onHoldCount: number;
  avgProcessingDays: number;
  automationRate: number;           // percentage 0–100
  aiProcessedCount: number;
  approvedThisWeek: number;
  submittedThisWeek: number;
  pendingCount: number;
}

export interface RecentActivityItem {
  id: string;
  permitId: string;
  permitNumber: string;
  applicantName: string;
  action: string;
  performedAt: string;
  isAutomated: boolean;
  automatedBy?: 'PowerAutomate' | 'AIAgent' | 'System';
  status?: PermitStatus;
}

// ─── API Shapes ───────────────────────────────────────────────────

export interface ApiError {
  message: string;
  status: number;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreatePermitRequest {
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  organizationName?: string;
  permitType: PermitType;
  description: string;
  projectAddress: string;
  expectedStartDate?: string;
}

export interface UpdatePermitStatusRequest {
  status: PermitStatus;
  reviewerNotes?: string;
  assignedReviewer?: string;
}

// ─── AI Agent ─────────────────────────────────────────────────────

export interface ClassifyRequest {
  description: string;
  applicantName?: string;
  projectAddress?: string;
}

export interface ClassifyResponse {
  suggestedType: PermitType;
  confidence: number;
  reasoning: string;
  requiredDocuments: string[];
  estimatedProcessingDays: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  additionalNotes?: string;
}

export interface IntakeRequest {
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  organizationName?: string;
  description: string;
  projectAddress: string;
  expectedStartDate?: string;
  permitType?: PermitType;
}

export interface IntakeResponse {
  permitId: string;
  permitNumber: string;
  status: PermitStatus;
  classification: ClassifyResponse;
  message: string;
}

// ─── Form Data ────────────────────────────────────────────────────

export interface SubmitFormStep1 {
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  organizationName: string;
}

export interface SubmitFormStep2 {
  permitType: PermitType | '';
  description: string;
  expectedStartDate: string;
  projectAddress: string;
}

export interface SubmitFormStep3 {
  documentsConfirmed: string[];
  agreeToTerms: boolean;
}

// ─── Required Documents Map ───────────────────────────────────────

export const PERMIT_TYPE_DOCUMENTS: Record<PermitType, string[]> = {
  Building: [
    'Site Plan / Plot Plan',
    'Architectural Drawings',
    'Structural Calculations',
    'Energy Compliance Documentation',
    'Property Ownership Proof',
  ],
  Grading: [
    'Grading Plan (stamped engineer)',
    'Soils Report / Geotechnical Study',
    'SWPPP (Storm Water Pollution Prevention Plan)',
    'Erosion Control Plan',
    'Hydrology Report',
  ],
  Encroachment: [
    'Traffic Control Plan',
    'Insurance Certificate ($1M liability)',
    'Site Map showing encroachment area',
    'Utility Notification (USA/811)',
    'Contractor License',
  ],
  SpecialEvent: [
    'Event Site Layout/Map',
    'Proof of Insurance',
    'Alcohol License (if applicable)',
    'Security Plan',
    'Noise Mitigation Plan',
    'Sanitation Plan',
  ],
  FireSafety: [
    'Fire Suppression System Plans',
    'Alarm System Plans',
    'Occupancy Load Calculations',
    'Egress Plan',
    'Material Safety Data Sheets',
  ],
  Demolition: [
    'Asbestos/Hazardous Material Survey',
    'Demolition Plan',
    'Utility Disconnect Letters',
    'Disposal Site Certification',
    'Structural Engineer Sign-off',
  ],
  Electrical: [
    'Electrical One-Line Diagram',
    'Load Calculations',
    'Panel Schedule',
    'Licensed Electrician Certification',
  ],
  Plumbing: [
    'Plumbing Isometric Drawings',
    'Fixture Schedule',
    'Licensed Plumber Certification',
    'Water/Sewer Connection Approval',
  ],
  Mechanical: [
    'HVAC Plans (stamped)',
    'Energy Compliance (Title 24)',
    'Duct Layout Diagram',
    'Licensed Contractor Certification',
  ],
  SignPermit: [
    'Sign Design Drawing (dimensions, materials)',
    'Site Plan showing sign location',
    'Property Owner Authorization',
    'Electrical Permit (if illuminated)',
  ],
};
