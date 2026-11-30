import { NextRequest, NextResponse } from 'next/server';

// Dev-only session status. Decodes the pipe-delimited dev token.
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const parts = token.split('|');
  if (parts.length !== 4) {
    return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
  }

  const [, owner_type, owner_id] = parts;
  return NextResponse.json({
    session: {
      owner_type,
      owner_id,
      runtime: 'claude',
      session_id: parts[0],
      permissions: [],
      expires_at: Date.now() + 24 * 60 * 60 * 1000,
      issued_at: Date.now(),
      founder_signed: owner_type === 'founder',
    },
  });
}
