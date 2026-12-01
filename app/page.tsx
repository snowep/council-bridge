export default function HomePage() {
  // NOTE: Redirect logic moved to clientside: AppAuthProvider (auth-context.tsx)
  // The provider checks localStorage for session_token and redirects after loading.
  // This page should never render directly - it's a transition slot.
  // The redirect happens in auth-context.tsx after refreshAuth() completes.
  return null;
}