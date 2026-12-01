import { NextResponse } from 'next/server';

export const config = {
  matcher: ['/((?!login|api|_next/static|_next/image|favicon.ico).*)'],
};

export function middleware(request: any) {
  // Root path redirect to dashboard
  // Check authentication status from cookie/token
  const sessionToken = request.cookies.get('session_token')?.value;

  if (request.nextUrl.pathname === '/') {
    const url = request.nextUrl.clone();

    if (!sessionToken) {
      // Not authenticated - redirect to login
      url.pathname = '/login';
      return NextResponse.redirect(url, 308);
    }

    // Authenticated - redirect to dashboard
    url.pathname = '/dashboard';
    return NextResponse.redirect(url, 308);
  }
}