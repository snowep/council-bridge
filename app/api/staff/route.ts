// Staff API Route - Next.js App Router
import { NextRequest, NextResponse } from 'next/server';

// Mock staff data
const mockStaff = [
  {
    staff_id: 'staff_alice',
    name: 'Alice',
    role: 'Lead Engineer',
    division_id: 'div_001',
    runtime_instances: ['sess_001'],
    permissions: ['read', 'write'],
    status: 'active',
    created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    staff_id: 'staff_bob',
    name: 'Bob',
    role: 'Marketing Director',
    division_id: 'div_002',
    runtime_instances: ['sess_002'],
    permissions: ['read', 'execute'],
    status: 'active',
    created_at: new Date(Date.now() - 55 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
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
      return NextResponse.json({ staff: [] }, { status: 401 });
    }

    return NextResponse.json({ staff: mockStaff });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ staff: [] }, { status: 500 });
  }
}