// Approvals API Route - Next.js App Router
// Handles GET /api/approvals, POST /api/approvals

import { NextRequest, NextResponse } from 'next/server';
import type { ApprovalRequest, ApprovalListResponse, ApprovalStatus } from '@/types/api';

// Mock approval data - matches the ApprovalRequest type structure
const mockApprovals: ApprovalRequest[] = [
  {
    approval_id: 'apr_001',
    requester_type: 'staff',
    requester_id: 'staff_alice',
    title: 'Review Q4 Marketing Budget',
    description: 'Review and approve Q4 marketing budget allocation',
    payload: { budget: 50000, quarter: 'Q4', category: 'marketing' },
    status: 'pending',
    expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    required_approvers: 2,
    current_approvers: 1,
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    approval_id: 'apr_002',
    requester_type: 'division',
    requester_id: 'division_marketing',
    title: 'Deploy AI Model Updates',
    description: 'Deploy AI model updates to production',
    payload: { model_version: '2.1.0', environment: 'production' },
    status: 'approved',
    expires_at: null,
    required_approvers: 1,
    current_approvers: 1,
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    approval_id: 'apr_003',
    requester_type: 'founder',
    requester_id: 'founder',
    title: 'Appoint New Council Seat',
    description: 'Approve new council seat candidate',
    payload: { candidate_id: 'cand_001', seat_type: 'permanent' },
    status: 'rejected',
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    required_approvers: 1,
    current_approvers: 0,
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

// Mock responses data
const mockResponses: {
  response_id: string;
  approval_id: string;
  responder_type: string;
  responder_id: string;
  decision: 'approve' | 'reject';
  rationale?: string;
  created_at: string;
}[] = [
  {
    response_id: 'resp_001',
    approval_id: 'apr_001',
    responder_type: 'staff',
    responder_id: 'staff_bob',
    decision: 'approve',
    rationale: 'Budget aligns with strategic priorities',
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    response_id: 'resp_002',
    approval_id: 'apr_001',
    responder_type: 'division',
    responder_id: 'division_alice',
    decision: 'approve',
    rationale: 'Good use of budget resources',
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    response_id: 'resp_003',
    approval_id: 'apr_002',
    responder_type: 'founder',
    responder_id: 'founder',
    decision: 'approve',
    rationale: 'Model update approved for deployment',
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

function getAuthContext(request: NextRequest): { owner_type: string; owner_id: string } | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  const parts = token.split('|');

  if (parts.length !== 4) {
    return null;
  }

  return {
    owner_type: parts[1],
    owner_id: parts[2],
  };
}

export async function GET(request: NextRequest): Promise<NextResponse<ApprovalListResponse>> {
  try {
    const authContext = getAuthContext(request);
    if (!authContext) {
      return NextResponse.json({ approvals: [], total_count: 0, limit: 50, offset: 0 }, { status: 401 });
    }

    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const limit = parseInt(url.searchParams.get('limit') || '50', 10);
    const offset = parseInt(url.searchParams.get('offset') || '0', 10);

    // Filter approvals
    let filtered = [...mockApprovals];

    if (status) {
      filtered = filtered.filter((a) => a.status === status as ApprovalStatus);
    }

    // Authorization: non-founders only see their own requests
    if (authContext.owner_type !== 'founder') {
      filtered = filtered.filter(
        (a) => a.requester_type === authContext.owner_type && a.requester_id === authContext.owner_id
      );
    }

    const total_count = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    const response: ApprovalListResponse = {
      approvals: paginated,
      total_count,
      limit,
      offset,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ approvals: [], total_count: 0, limit: 50, offset: 0 }, { status: 500 });
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const authContext = getAuthContext(request);
    if (!authContext) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Only founders can create approval requests
    if (authContext.owner_type !== 'founder') {
      return NextResponse.json(
        { error: 'Founder authorization required' },
        { status: 403 }
      );
    }

    const body = await request.json();

    const newApproval: ApprovalRequest = {
      approval_id: `apr_${Date.now()}`,
      requester_type: body.requester_type || 'founder',
      requester_id: body.requester_id || authContext.owner_id,
      title: body.title,
      description: body.description || '',
      payload: body.payload || {},
      status: 'pending' as ApprovalStatus,
      expires_at: body.expires_at || null,
      required_approvers: body.required_approvers || 1,
      current_approvers: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return NextResponse.json({ approval: newApproval }, { status: 201 });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Failed to create approval request' },
      { status: 500 }
    );
  }
}

// Export mock data for use by other routes
export { mockApprovals, mockResponses };