// Executions Pending Count API Route - Next.js App Router
import { NextRequest, NextResponse } from 'next/server';

// Mock pending count - in production this would query the database
const mockPendingCount = {
  pending_count: 1,
};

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
      return NextResponse.json({ pending_count: 0 }, { status: 401 });
    }

    return NextResponse.json(mockPendingCount);
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ pending_count: 0 }, { status: 500 });
  }
}