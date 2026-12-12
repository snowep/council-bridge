// GET /api/council/claude-code/status
// Lightweight readiness polling — never spawns claude -p on every request.
// Returns installation + auth status + cached executionReady from the adapter.

import { claudeCodeAdapter } from "@/src/domains/council/runtime/claude-code-adapter";

export async function GET(request: Request) {
  const adapter = claudeCodeAdapter;

  // Lightweight check: installation + auth only — NO claude spawn
  const installation = await adapter.isInstallationValid();
  const authenticated = await adapter.isAuthenticated();

  if (!installation || !authenticated) {
    return new Response(
      JSON.stringify({
        ready: false,
        installation,
        authenticated,
        reason: "installation_or_auth_issue",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  // Return readiness state from cached executionReady
  // executionReady is preserved across polls — NO re-spawning claude
  return new Response(
    JSON.stringify({
      ready: true,
      installation,
      authenticated,
      executionReady: adapter.executionReady,
      lastVerification: adapter.lastVerificationAt,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }
  );
}

