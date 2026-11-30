// Approval Responses API Route - Next.js App Router
// Handles GET /api/approvals/:id/responses

import { NextRequest, NextResponse } from 'next/server';
import type { ApprovalResponse } from '@/types/api';
import { mockApprovals, mockResponses } from '../../route';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ responses: [], total_count: 0, limit: 50, offset: 0 }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const parts = token.split('|');

    if (parts.length !== 4) {
      return NextResponse.json({ responses: [], total_count: 0, limit: 50, offset: 0 }, { status: 401 });
    }

    const owner_type = parts[1];
    const owner_id = parts[2];

    // Extract approval ID from URL
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const approvalId = pathParts[pathParts.length - 1];

    const approval = mockApprovals.find((a) => a.approval_id === approvalId);
    if (!approval) {
      return NextResponse.json({ error: 'Approval not found' }, { status: 404 });
    }

    // Authorization check
    if (owner_type !== 'founder') {
      if (approval.requester_type !== owner_type || approval.requester_id !== owner_id) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 });
      }
    }

    const responses = mockResponses.filter((r) => r.approval_id === approvalId);

    return NextResponse.json({
      responses,
      total_count: responses.length,
      limit: 50,
      offset: 0,
    });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ responses: [], total_count: 0, limit: 50, offset: 0 }, { status: 500 });
  }
}