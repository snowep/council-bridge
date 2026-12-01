// Auth Configuration and Mode Management
// Phase 8: Production-ready auth with explicit mode control
// Phase 10: Local single-user Founder mode

import crypto from 'crypto';

export type AuthMode = 'development' | 'production';

const envMode = process.env.AUTH_MODE as AuthMode || 'development';

export interface AuthConfig {
  mode: AuthMode;
  session_timeout_ms: number;
  max_sessions: number;
  require_founder_signature_for: string[];
  allow_hardcoded_fallback: boolean;
  local_single_user_mode: boolean;
  local_single_user_bind_address: string;
  session_secret: string;
}

function getPersistedDevSecret(): string | null {
  try {
    const secret = localStorage.getItem('dev_auth_secret');
    return secret || null;
  } catch {
    // localStorage not available (SSR, test env)
    return null;
  }
}

function savePersistedDevSecret(secret: string): void {
  try {
    localStorage.setItem('dev_auth_secret', secret);
  } catch {
    // localStorage not available (SSR, test env) - no-op
  }
}

function generateDevSecret(): string {
  const secret = crypto.randomBytes(32).toString('base64url');
  savePersistedDevSecret(secret);
  return secret;
}

export const DEFAULT_AUTH_CONFIG: AuthConfig = {
  mode: envMode,
  session_timeout_ms: 30 * 60 * 1000,
  max_sessions: 100,
  require_founder_signature_for: [
    'approve_execution',
    'approve_cross_division_access',
    'create_division',
    'update_division_head',
    'revoke_cross_division_access',
    'create_session'
  ],
  allow_hardcoded_fallback: false,
  local_single_user_mode: process.env.LOCAL_SINGLE_USER_MODE === 'true',
  local_single_user_bind_address: process.env.LOCAL_SINGLE_USER_BIND_ADDRESS || '127.0.0.1',
  session_secret: ''
};

export function getAuthConfig(): AuthConfig {
  const mode = (process.env.AUTH_MODE as AuthMode) || 'development';
  const envSecret = process.env.SESSION_SECRET;

  if (mode === 'production') {
    if (!envSecret) {
      throw new Error('SESSION_SECRET must be set in production mode');
    }
    if (envSecret.length < 32) {
      throw new Error('SESSION_SECRET must be at least 32 characters in production mode');
    }
    return {
      ...DEFAULT_AUTH_CONFIG,
      mode,
      allow_hardcoded_fallback: false,
      local_single_user_mode: process.env.LOCAL_SINGLE_USER_MODE === 'true',
      local_single_user_bind_address: process.env.LOCAL_SINGLE_USER_BIND_ADDRESS || '127.0.0.1',
      session_secret: envSecret
    };
  }

  // Development mode: use env secret or persist dev secret in localStorage
  const persistedSecret = getPersistedDevSecret();
  if (!persistedSecret) {
    // First call in this session: generate and persist
    generateDevSecret();
  }
  return {
    ...DEFAULT_AUTH_CONFIG,
    mode,
    allow_hardcoded_fallback: process.env.ALLOW_HARDCODED_FALLBACK === 'true',
    local_single_user_mode: process.env.LOCAL_SINGLE_USER_MODE === 'true',
    local_single_user_bind_address: process.env.LOCAL_SINGLE_USER_BIND_ADDRESS || '127.0.0.1',
    session_secret: getPersistedDevSecret() || DEFAULT_AUTH_CONFIG.session_secret
  };
}

export function isProductionMode(): boolean {
  return getAuthConfig().mode === 'production';
}

export function isDevelopmentMode(): boolean {
  return getAuthConfig().mode === 'development';
}

export function isLocalSingleUserMode(): boolean {
  return getAuthConfig().local_single_user_mode;
}

export function getLocalBindAddress(): string {
  return getAuthConfig().local_single_user_bind_address;
}