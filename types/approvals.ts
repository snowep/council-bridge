// Approval types matching the user specification
// Used by the Approvals page in app/(dashboard)/approvals/page.tsx

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export interface ApprovalRequest {
  approval_id: string;
  requester_type: 'staff' | 'division' | 'founder';
  requester_id: string;
  title: string;
  description: string;
  payload: Record<string, unknown>;
  status: ApprovalStatus;
  created_at: string;
  updated_at: string;
  expires_at: string | null;
  required_approvers: number;
  current_approvers: number;
}

export interface ApprovalResponse {
  response_id: string;
  approval_id: string;
  responder_type: 'staff' | 'division' | 'founder';
  responder_id: string;
  decision: 'approve' | 'reject';
  rationale?: string;
  created_at: string;
}

export interface ApprovalListResponse {
  approvals: ApprovalRequest[];
  total_count: number;
  limit: number;
  offset: number;
}