// Individual Approval API Route - Next.js App Router
// Handles GET /api/approvals/:id

import { NextRequest, NextResponse } from 'next/server';
import { mockApprovals } from '../route';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const parts = token.split('|');

    if (parts.length !== 4) {
      return NextResponse.json({ error: 'Invalid token format' }, { status: 401 });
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

    return NextResponse.json({ approval });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ error: 'Failed to fetch approval' }, { status: 500 });
  }
}