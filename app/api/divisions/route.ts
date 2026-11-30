// Divisions API Route - Next.js App Router
import { NextRequest, NextResponse } from 'next/server';

// Mock division data
const mockDivisions = [
  {
    division_id: 'div_001',
    name: 'Engineering',
    description: 'Core engineering operations',
    head_staff_id: 'staff_alice',
    budget_limit: 100000,
    permissions: ['read', 'write'],
    strategic_objectives: ['Product development', 'Infrastructure'],
    created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    division_id: 'div_002',
    name: 'Marketing',
    description: 'Marketing and growth initiatives',
    head_staff_id: 'staff_bob',
    budget_limit: 50000,
    permissions: ['read', 'execute'],
    strategic_objectives: ['Brand awareness', 'Customer acquisition'],
    created_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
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
      return NextResponse.json({ divisions: [], error: 'Authentication required' }, { status: 401 });
    }

    return NextResponse.json({ divisions: mockDivisions });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ divisions: [], error: 'Failed to fetch divisions' }, { status: 500 });
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const authContext = getAuthContext(request);
    if (!authContext) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (authContext.owner_type !== 'founder') {
      return NextResponse.json({ error: 'Founder authorization required' }, { status: 403 });
    }

    const body = await request.json();

    const newDivision = {
      division_id: `div_${Date.now()}`,
      name: body.name || 'New Division',
      description: body.description || '',
      head_staff_id: body.head_staff_id || null,
      budget_limit: body.budget_limit || 0,
      permissions: body.permissions || [],
      strategic_objectives: body.strategic_objectives || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    mockDivisions.push(newDivision);

    return NextResponse.json({ division: newDivision }, { status: 201 });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ error: 'Failed to create division' }, { status: 500 });
  }
}