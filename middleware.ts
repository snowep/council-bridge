export const config = {
  matcher: '/',
};

export function middleware(request: any) {
  // Root path redirect to dashboard
  if (request.nextUrl.pathname === '/') {
    return Response.redirect('/dashboard', 308);
  }
}