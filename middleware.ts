import { NextResponse } from 'next/server';

export const config = {
  matcher: ['/((?!login|api|_next/static|_next/image|favicon.ico).*)'],
};

// NOTE: Authentication state is managed by the client-side AuthContext in localStorage.
// The server Express backend validates session tokens on API requests.
// Direct navigation protection is handled on the client side via the AuthProvider.
// Do not use cookie-based auth here - the frontend uses localStorage.
export function middleware(request: any) {
  // Middleware disabled - auth state is client-controlled via localStorage.
  // The AuthProvider handles loading auth state and redirecting after check.
  // This avoids the mismatch between cookie (middleware) and localStorage (client).
  return NextResponse.next();
}