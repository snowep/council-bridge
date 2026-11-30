// Executions API Route - Next.js App Router
import { NextRequest, NextResponse } from 'next/server';

// Mock execution data
const mockExecutions: {
  execution_id: string;
  task_id: string;
  requested_by_type: string;
  requested_by_id: string;
  autonomy_level: number;
  action_description: string;
  action_payload: Record<string, unknown>;
  status: string;
  approval_request_id: string | null;
  approval_id: string | null;
  permission_grants: string[];
  error_message: string | null;
  result_payload: Record<string, unknown> | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}[] = [
  {
    execution_id: 'exec_001',
    task_id: 'task_001',
    requested_by_type: 'staff',
    requested_by_id: 'staff_alice',
    autonomy_level: 2,
    action_description: 'Review Q4 Marketing Budget',
    action_payload: { budget: 50000, quarter: 'Q4' },
    status: 'pending',
    approval_request_id: 'apr_001',
    approval_id: null,
    permission_grants: [],
    error_message: null,
    result_payload: null,
    started_at: null,
    completed_at: null,
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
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

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const authContext = getAuthContext(request);
    if (!authContext) {
      return NextResponse.json({ executions: [], total_count: 0 }, { status: 401 });
    }

    const url = new URL(request.url);
    const status = url.searchParams.get('status');

    let filtered = [...mockExecutions];
    if (status) {
      filtered = filtered.filter(e => e.status === status);
    }

    return NextResponse.json({
      executions: filtered,
      total_count: filtered.length,
    });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ executions: [], total_count: 0 }, { status: 500 });
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const authContext = getAuthContext(request);
    if (!authContext) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();

    const newExecution = {
      execution_id: `exec_${Date.now()}`,
      task_id: body.task_id,
      requested_by_type: authContext.owner_type,
      requested_by_id: authContext.owner_id,
      autonomy_level: body.autonomy_level || 1,
      action_description: body.action_description,
      action_payload: body.action_payload || {},
      status: 'pending',
      approval_request_id: body.approval_request_id || null,
      approval_id: null,
      permission_grants: [],
      error_message: null,
      result_payload: null,
      started_at: null,
      completed_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    mockExecutions.push(newExecution);

    return NextResponse.json({ execution: newExecution }, { status: 201 });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ error: 'Failed to create execution' }, { status: 500 });
  }
}

// Pending count endpoint
export async function HEAD(request: NextRequest): Promise<NextResponse> {
  try {
    const authContext = getAuthContext(request);
    if (!authContext) {
      return NextResponse.json({ pending_count: 0 }, { status: 401 });
    }

    const pendingCount = mockExecutions.filter(e => e.status === 'pending').length;
    return NextResponse.json({ pending_count: pendingCount });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ pending_count: 0 }, { status: 500 });
  }
}