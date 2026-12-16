export type TicketStatus =
  | 'created'
  | 'pending-assignment'
  | 'assigned'
  | 'in-progress'
  | 'on-hold'
  | 'resolved'
  | 'closed'
  | 'reopened';

export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  created: 'Created',
  'pending-assignment': 'Pending Assignment',
  assigned: 'Assigned',
  'in-progress': 'In Progress',
  'on-hold': 'On Hold',
  resolved: 'Resolved',
  closed: 'Closed',
  reopened: 'Reopened',
};

export const TICKET_STATUSES = Object.keys(TICKET_STATUS_LABELS) as TicketStatus[];

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

// NEW: priorities in order, lowest first (also used for sorting by priority)
export const TICKET_PRIORITIES = Object.keys(TICKET_PRIORITY_LABELS) as TicketPriority[];

export type StatusGroup = 'open' | 'inProgress' | 'resolved';

export const STATUS_GROUPS: Record<StatusGroup, TicketStatus[]> = {
  open: ['created', 'pending-assignment', 'assigned', 'reopened'],
  inProgress: ['in-progress', 'on-hold'],
  resolved: ['resolved', 'closed'],
};

export interface TicketCategory {
  id: number;
  name: string;
  icon: string;
  team: 'it' | 'hr';
  department: string; // NEW: the department that handles this category
  requiresApproval?: boolean; // new requests in this category start as "pending approval"
  active?: boolean; // false = hidden from new tickets. A missing value means active
}
export const isCategoryActive = (category: Pick<TicketCategory, 'active'>): boolean => category.active !== false;

// NEW: what we remember about an uploaded file (not the file itself)
export interface TicketAttachment {
  name: string;
  size: number; // bytes
}

export type ApprovalState = 'pending' | 'approved' | 'rejected';

export interface TicketApproval {
  state: ApprovalState;
  decidedBy?: string;
  decidedAt?: string; // ISO
  note?: string; // approval note, or the rejection reason
}
export interface TicketFeedback {
  rating: number; // 1-5
  comment: string;
  submittedAt: string;
}
export interface Ticket {
  id: string;
  title: string;
  description: string;
  categoryId: number;
  department: string;
  priority: TicketPriority;
  status: TicketStatus;
  requesterId: number;
  requesterName?: string; // display name, when the data source knows it
  assignedAgent: string | null;
  createdAt: string;
  updatedAt: string;
  relatedAsset?: string; // NEW and optional, so existing mock tickets stay valid
  attachments?: TicketAttachment[]; // NEW and optional
  feedback?: TicketFeedback; // set once the requester rates the resolution
  approval?: TicketApproval; // only on categories that need approval
}

// NEW: what the Create Ticket form sends to the service
export interface CreateTicketRequest {
  title: string;
  description: string;
  department: string;
  categoryId: number;
  priority: TicketPriority;
  relatedAsset: string;
  files: File[]; // real File objects; the API will receive them as multipart FormData
}