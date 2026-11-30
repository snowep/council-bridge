import { NextRequest, NextResponse } from 'next/server';

// Dev-only session endpoint. Token format matches the pipe-delimited tokens
// parsed by the other mocked API routes: session_id|owner_type|owner_id|sig
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const owner_type = body.owner_type ?? 'founder';
    const owner_id = body.owner_id ?? 'founder';
    const session_id = `dev-${Date.now()}`;
    const session_token = `${session_id}|${owner_type}|${owner_id}|dev`;
    return NextResponse.json({ session_token });
  } catch {
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 });
  }
}

export async function DELETE() {
  return NextResponse.json({ success: true });
}
