// Server with Production-Ready Authentication
// Phase 8: Explicit auth modes, fail-closed in production
// Phase 10: Modular route registration

import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';

import { createDatabase, DatabaseInstance } from './database.js';
import {
  startSessionCleanupInterval,
  stopSessionCleanupInterval,
  getSessionStats,
  setDbSessionStore
} from './auth/session.js';

import {
  verifyFounderOperation,
  getFounderKeyId,
  getFounderPublicKey,
  startNonceCleanupInterval,
  stopNonceCleanupInterval,
  initializeFounderKeys
} from './auth/founder.js';

// Import setDatabaseInstance after database.ts to ensure proper initialization order
import { setDatabaseInstance as setDbInstance } from './database.js';

import {
  getAuthConfig,
  isProductionMode,
  isDevelopmentMode,
  isLocalSingleUserMode,
  getLocalBindAddress,
  validateAuthMode,
  validateFounderKeyConfiguration,
  validateLocalSingleUserConfig
} from './auth/index.js';

// Shared error map for founder signature verification errors
const FOUNDER_ERROR_MAP: Record<string, { status: number; code: string; message: string }> = {
  'NO_KEYS': { status: 500, code: 'FOUNDER_KEYS_MISSING', message: 'Founder keys not initialized' },
  'KEY_MISMATCH': { status: 403, code: 'FOUNDER_KEY_MISMATCH', message: 'Key ID mismatch - key rotation may have occurred' },
  'TIMESTAMP_EXPIRED': { status: 403, code: 'FOUNDER_TIMESTAMP_EXPIRED', message: 'Signature timestamp expired or in future' },
  'NONCE_MISSING': { status: 403, code: 'FOUNDER_NONCE_MISSING', message: 'Nonce is required' },
  'NONCE_TOO_LONG': { status: 403, code: 'FOUNDER_NONCE_TOO_LONG', message: 'Nonce exceeds maximum length' },
  'NONCE_MALFORMED': { status: 403, code: 'FOUNDER_NONCE_MALFORMED', message: 'Nonce contains invalid characters' },
  'NONCE_REPLAY': { status: 403, code: 'FOUNDER_NONCE_REPLAY', message: 'Nonce already consumed - replay attack detected' },
  'INVALID_SIGNATURE': { status: 403, code: 'FOUNDER_SIGNATURE_INVALID', message: 'Invalid founder signature' },
  'VERIFICATION_ERROR': { status: 500, code: 'FOUNDER_VERIFICATION_ERROR', message: 'Signature verification failed' }
};

function handleFounderVerificationError(res: Response, result: { valid: boolean; error?: string }) {
  const errorInfo = FOUNDER_ERROR_MAP[result.error || 'INVALID_SIGNATURE'] || FOUNDER_ERROR_MAP['INVALID_SIGNATURE'];
  return res.status(errorInfo.status).json({
    error: errorInfo.message,
    code: errorInfo.code
  });
}

import {
  createTaskAutonomyLevel,
  listTaskAutonomyLevels,
  requestExecution,
  approveExecution,
  getExecutionHistory,
  setCryptoModule
} from './council/operations.js';

import { createRuntimeOwnershipGuard, mcpOwnershipErrorResponse } from './runtime/runtime-ownership.middleware.js';
import { createRuntimeExecutionGuard } from './runtime/runtime-execution-guard.js';

import { registerMcpTools } from './mcp/tools.js';

// Import route modules
import messagesRoutes from './api/routes/messages.routes.js';
import meetingsRoutes from './api/routes/meetings.routes.js';
import councilRoutes from './api/routes/council.routes.js';
import memoryRoutes from './api/routes/memory.routes.js';
import divisionsRoutes from './api/routes/divisions.routes.js';
import staffRoutes from './api/routes/staff.routes.js';
import tasksRoutes from './api/routes/tasks.routes.js';
import executionsRoutes from './api/routes/executions.routes.js';
import approvalsRoutes from './api/routes/approvals.routes.js';
import deliverablesRoutes from './api/routes/deliverables.routes.js';
import qualityRoutes from './api/routes/quality.routes.js';
import activityRoutes from './api/routes/activity.routes.js';
import hermesBridgeRoutes from './api/routes/hermes-bridge.routes.js';
import discussionRoutes from './api/routes/discussion.routes.js';

// Import middleware
import { authMiddleware, getAuthContext, mcpRuntimeAuthMiddleware } from './api/middleware/authentication.js';
import { errorHandler } from './api/middleware/error-handler.js';

// Initialize crypto module for operations
setCryptoModule(crypto);

const app = express();

// CORS configuration - allow environment override for production
const corsOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://localhost:5174'];

app.use(cors({
  origin: corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Accept-Encoding', 'Accept-Language'],
}));
app.use(express.json());

// Database instance
let db: DatabaseInstance;

// Initialize database
async function initDb() {
  try {
    const dbPath = process.env.DATABASE_PATH;
    const isProduction = process.env.NODE_ENV === 'production';

    if (isProduction && (!dbPath || dbPath === ':memory:')) {
      console.error('❌ PRODUCTION ERROR: DATABASE_PATH environment variable is required and must point to a persistent database file. In-memory database (:memory:) is not allowed in production.');
      process.exit(1);
    }

    const effectiveDbPath = dbPath || (isProduction ? '' : undefined);
    db = createDatabase(effectiveDbPath);
  } catch (error) {
    console.error('❌ Database initialization failed:', error instanceof Error ? error.message : 'Unknown error');
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
    throw error;
  }
}

// Auth mode configuration
const config = getAuthConfig();
const PRODUCTION_MODE = isProductionMode();
const DEVELOPMENT_MODE = isDevelopmentMode();
const LOCAL_MODE = isLocalSingleUserMode();
const LOCAL_BIND_ADDRESS = getLocalBindAddress();

// Validate auth configuration on startup
const authValidation = validateAuthMode();
if (!authValidation.valid) {
  console.error('⚠️  AUTH CONFIGURATION ERRORS:');
  for (const error of authValidation.errors) {
    console.error(`   - ${error}`);
  }
  if (PRODUCTION_MODE) {
    console.error('❌ Server will not start in production with invalid auth config');
    process.exit(1);
  }
}

// SEC-04: Validate Founder key configuration on startup
// Auto-initialize founder keys in development mode if missing
const founderKeyValidation = validateFounderKeyConfiguration();
if (!founderKeyValidation.valid) {
  console.error('⚠️  FOUNDER KEY CONFIGURATION ERRORS:');
  for (const error of founderKeyValidation.errors) {
    console.error(`   - ${error}`);
  }
  if (PRODUCTION_MODE) {
    console.error('❌ Server will not start in production without valid Founder keys');
    process.exit(1);
  }
  // Auto-initialize founder keys in non-production mode
  const keys = initializeFounderKeys();
  console.log(`🔐 Founder keys auto-initialized (key_id: ${keys.key_id})`);
}

// Validate local single-user mode configuration
const localConfigValidation = validateLocalSingleUserConfig();
if (!localConfigValidation.valid) {
  console.error('⚠️  LOCAL SINGLE-USER MODE CONFIGURATION ERRORS:');
  for (const error of localConfigValidation.errors) {
    console.error(`   - ${error}`);
  }
  console.error('❌ Server will not start with invalid local single-user mode config');
  process.exit(1);
}

console.log(`🔐 Auth Mode: ${config.mode.toUpperCase()}`);
console.log(`🔐 Hardcoded Fallback: ${config.allow_hardcoded_fallback ? 'ENABLED (development only)' : 'DISABLED'}`);
console.log(`🔐 Session Timeout: ${config.session_timeout_ms / 1000 / 60} minutes`);
console.log(`🔐 Founder Key ID: ${getFounderKeyId() ?? 'NOT INITIALIZED'}`);
if (LOCAL_MODE) {
  console.log(`🔐 Local Single-User Mode: ENABLED (bind: ${LOCAL_BIND_ADDRESS})`);
  console.log(`🔐 Loopback Restriction: ACTIVE`);
}

// Rate limiting for founder-signature endpoints (DoS protection)
const founderSignatureRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: { error: 'Too many founder signature attempts', code: 'RATE_LIMITED' },
  standardHeaders: true,
  legacyHeaders: false
});

// Helper to check for loopback addresses (same logic as authentication.ts)
function isLoopbackAddress(ip: string | undefined): boolean {
  if (!ip) return false;
  // IPv4 loopback
  if (ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1') return true;
  // IPv4 loopback range
  if (ip.startsWith('127.')) return true;
  // IPv6 loopback
  if (ip === 'localhost') return true;
  return false;
}

// Helper to get client IP from request
function getClientIp(req: Request): string {
  return req.socket?.remoteAddress || req.ip || 'unknown';
}

// Founder signature middleware for privileged operations
function founderSignatureMiddleware(requiredOperations: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { founder_signature, founder_timestamp, founder_nonce, founder_key_id } = req.body;
    const operation = req.path.replace('/api/', '');

    if (!requiredOperations.includes(operation)) {
      return next();
    }

    if (!founder_signature) {
      return res.status(403).json({
        error: 'Founder signature required for this operation',
        code: 'FOUNDER_SIGNATURE_REQUIRED',
        operation
      });
    }

    if (!founder_timestamp || !founder_nonce || !founder_key_id) {
      return res.status(403).json({
        error: 'Founder signature missing required fields (timestamp, nonce, key_id)',
        code: 'FOUNDER_SIGNATURE_INCOMPLETE'
      });
    }

    const body = { ...req.body };
    delete body.founder_signature;
    delete body.founder_timestamp;
    delete body.founder_nonce;
    delete body.founder_key_id;

    const result = verifyFounderOperation(
      operation,
      body,
      founder_signature,
      founder_timestamp,
      founder_nonce,
      founder_key_id
    );

    if (!result.valid) {
      return handleFounderVerificationError(res, result);
    }

    (req as any).authContext = {
      owner_type: 'founder',
      owner_id: 'founder',
      runtime: 'claude',
      session_id: 'dev-fallback',
      permissions: [],
      expires_at: Infinity,
      issued_at: Date.now(),
      founder_signed: true
    };

    next();
  };
}

// ============================================================
// ROUTE REGISTRATION
// ============================================================

// Health check (no auth)
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    auth_mode: config.mode,
    fallback_enabled: config.allow_hardcoded_fallback
  });
});

// Auth endpoints (some without auth middleware for session creation)
app.post('/api/auth/session', founderSignatureRateLimit, async (req, res) => {
  try {
    const { owner_type, owner_id, runtime } = req.body;
    const clientIp = getClientIp(req);
    const authHeader = req.headers.authorization;

    // Validate request body fields
    if (!owner_type || !owner_id || !runtime) {
      return res.status(400).json({ error: 'owner_type, owner_id, and runtime required' });
    }

    if (!['founder', 'staff', 'division', 'seat'].includes(owner_type)) {
      return res.status(400).json({ error: 'Invalid owner_type' });
    }

    // Only Claude Code is supported for new sessions (Hermes integration disabled per Phase 1 scope)
    if (!['claude'].includes(runtime)) {
      return res.status(400).json({ error: 'Invalid runtime. Only claude runtime is supported for new sessions.' });
    }

    // Reject Hermes runtime assignments for new sessions (preserve historical Hermes records)
    if (runtime === 'hermes') {
      return res.status(400).json({
        error: 'Hermes integration is disabled for new sessions. Historical Hermes records are preserved.',
        code: 'HERMES_DISABLED'
      });
    }

    // Founder session provisioning - requires founder signature in production
    if (owner_type === 'founder' && owner_id === 'founder') {
      if (PRODUCTION_MODE) {
        const { founder_signature, founder_timestamp, founder_nonce, founder_key_id } = req.body;

        if (!founder_signature || !founder_timestamp || !founder_nonce || !founder_key_id) {
          return res.status(403).json({
            error: 'Founder signature required for Founder session provisioning',
            code: 'FOUNDER_SIGNATURE_REQUIRED',
            required_fields: ['founder_signature', 'founder_timestamp', 'founder_nonce', 'founder_key_id']
          });
        }

        const body = { ...req.body };
        delete body.founder_signature;
        delete body.founder_timestamp;
        delete body.founder_nonce;
        delete body.founder_key_id;

        const result = verifyFounderOperation(
          'create_session',
          body,
          founder_signature,
          founder_timestamp,
          founder_nonce,
          founder_key_id
        );

        if (!result.valid) {
          return handleFounderVerificationError(res, result);
        }
      } else if (LOCAL_MODE && isLoopbackAddress(clientIp)) {
        // Local single-user mode: loopback only
      } else {
        return res.status(403).json({
          error: 'Founder session provisioning requires authentication in non-local development mode',
          code: 'FOUNDER_SESSION_REQUIRES_AUTH'
        });
      }

      // For Founder, create session using the authenticated/verified owner_type and owner_id
      const { generateSessionToken } = await import('./auth/session.js');
      const token = generateSessionToken({
        owner_type,
        owner_id,
        runtime,
        client_ip: clientIp,
        user_agent: req.get('user-agent')
      });

      // Set session_token as HttpOnly cookie for middleware compatibility
      res.cookie('session_token', token, {
        httpOnly: true,
        secure: !LOCAL_MODE, // Secure in production, allow non-secure in local dev
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: '/',
      });

      return res.json({ session_token: token });
    }

    // Staff/Division/Seat session provisioning - REQUIRES credential token
    // Anonymous requests must be rejected for these identity types
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Authentication required for session provisioning',
        code: 'AUTH_REQUIRED'
      });
    }

    const credentialToken = authHeader.substring(7);
    const { validateIdentityCredential } = await import('./auth/identity-credentials.js');

    const validation = validateIdentityCredential(db, credentialToken, owner_type as 'staff' | 'division' | 'seat');
    if (!validation.valid) {
      return res.status(401).json({
        error: validation.error?.message || 'Invalid credential',
        code: validation.error?.code || 'CREDENTIAL_INVALID'
      });
    }

    // Credential validated successfully - use principal from credential (not request body)
    const principal = validation.principal!;

    // SECURITY: Reject if request body conflicts with credential's identity
    if (owner_id !== principal.identityId) {
      return res.status(403).json({
        error: 'Request body owner_id does not match credential identity',
        code: 'IDENTITY_MISMATCH'
      });
    }

    // SECURITY: Use runtime from credential, not request body
    const effectiveRuntime = principal.runtimeId;
    if (runtime !== effectiveRuntime) {
      return res.status(403).json({
        error: 'Request body runtime does not match credential runtime',
        code: 'RUNTIME_MISMATCH'
      });
    }

    const { generateSessionToken } = await import('./auth/session.js');
    const token = generateSessionToken({
      owner_type: principal.type,
      owner_id: principal.identityId,
      runtime: effectiveRuntime,
      client_ip: clientIp,
      user_agent: req.get('user-agent')
    });

    // Set session_token as HttpOnly cookie for middleware compatibility
    res.cookie('session_token', token, {
      httpOnly: true,
      secure: !LOCAL_MODE, // Secure in production, allow non-secure in local dev
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });

    res.json({ session_token: token });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

app.delete('/api/auth/session', authMiddleware, async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Session token required' });
    }

    const token = authHeader.substring(7);
    const { invalidateSession } = await import('./auth/session.js');

    const parts = token.split('|');
    if (parts.length !== 4) {
      return res.status(400).json({ error: 'Invalid token format' });
    }

    const session_id = parts[0];
    const result = invalidateSession(session_id);

    // Clear session_token cookie on logout
    res.clearCookie('session_token', {
      httpOnly: true,
      secure: !LOCAL_MODE,
      sameSite: 'lax',
      path: '/',
    });

    res.json({ revoked: result.invalidated, session_id, error: result.error });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

app.get('/api/auth/status', authMiddleware, async (req, res) => {
  const ctx = getAuthContext(req);
  const { listActiveSessions, cleanupExpiredSessions, getSessionStats } = await import('./auth/session.js');

  res.json({
    authenticated: !!ctx,
    auth_mode: config.mode,
    session: ctx ? {
      owner_type: ctx.owner_type,
      owner_id: ctx.owner_id,
      runtime: ctx.runtime,
      session_id: ctx.session_id,
      expires_at: ctx.expires_at,
      founder_signed: ctx.founder_signed
    } : null,
    stats: getSessionStats()
  });
});

app.get('/api/auth/founder/public-key', async (req, res) => {
  const publicKey = getFounderPublicKey();
  const keyId = getFounderKeyId();

  if (!publicKey) {
    return res.status(404).json({ error: 'Founder keys not initialized' });
  }

  res.json({ public_key: publicKey, key_id: keyId });
});

// Task Autonomy endpoints (require Founder for write)
app.post('/api/task-autonomy',
  authMiddleware,
  founderSignatureRateLimit,
  founderSignatureMiddleware(config.require_founder_signature_for),
  async (req, res) => {
    try {
      const { CreateTaskAutonomyLevelInputSchema } = await import('./council/types.js');
      const input = CreateTaskAutonomyLevelInputSchema.parse(req.body);
      const ctx = getAuthContext(req)!;

      if (ctx.owner_type !== 'founder') {
        return res.status(403).json({ error: 'Founder authorization required' });
      }

      const result = createTaskAutonomyLevel(db, ctx, input);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }
);

app.get('/api/task-autonomy', authMiddleware, async (req, res) => {
  try {
    const levels = listTaskAutonomyLevels(db);
    res.json(levels);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch task autonomy levels' });
  }
});

// Register modular route handlers
app.use('/api/messages', messagesRoutes);
app.use('/api/meetings', meetingsRoutes);
app.use('/api/council', councilRoutes);
app.use('/api/memory', memoryRoutes);
app.use('/api/divisions', divisionsRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/executions', executionsRoutes);
app.use('/api/approvals', approvalsRoutes);
app.use('/api/deliverables', deliverablesRoutes);
app.use('/api/quality-thresholds', qualityRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/hermes', hermesBridgeRoutes);
app.use('/api/discussions', discussionRoutes);

// Import and register runtime routes
import runtimeRoutes from './api/routes/runtime.routes.js';
import metricsRoutes from './api/routes/metrics.routes.js';
app.use('/api/runtime', runtimeRoutes);
app.use('/api/metrics', metricsRoutes);

// MCP endpoint - create new server+transport per request for stateless operation
// NOTE: OPTIONS preflight must be handled BEFORE auth middleware
app.options('/mcp', mcpRuntimeAuthMiddleware, (req, res) => {
  res.status(200).json({ success: true });
});

app.all('/mcp', mcpRuntimeAuthMiddleware, async (req, res) => {
  // Add text/event-stream to Accept header for Claude Code compatibility
  // The MCP SDK's handleGetRequest requires this for SSE streaming
  const acceptHeader = req.headers.accept || '';
  if (!acceptHeader.includes('text/event-stream')) {
    req.headers.accept = acceptHeader
      ? `${acceptHeader}, text/event-stream`
      : 'text/event-stream';
  }

  // Runtime ownership check - enforce single active runtime at MCP boundary
  const authContext = getAuthContext(req);
  if (!authContext) {
    res.status(401).json({
      error: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication required to access MCP tools'
    });
    return;
  }

  const checkOwnership = createRuntimeOwnershipGuard(db);
  const ownershipResult = checkOwnership(authContext);

  if (!ownershipResult.allowed) {
    // Return MCP-formatted error for ownership violations
    const errorResponse = mcpOwnershipErrorResponse(ownershipResult);
    res.status(403).json(errorResponse);
    return;
  }

  // Attach ownership info for tools to use if needed
  (req as any).runtimeOwnership = ownershipResult;

  // Use executeWithGuard for full TOCTOU protection including abort on permit loss
  const executionGuard = createRuntimeExecutionGuard(db);
  const result = await executionGuard.executeWithGuard(authContext, async (ctx, signal) => {
    const requestTransport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined
    });

    const requestMcpServer = new McpServer({ name: 'council-bridge', version: '1.0.0' }, { capabilities: { tools: {} } });
    await requestMcpServer.connect(requestTransport);
    // Pass the guard's AbortSignal to tool handlers for TOCTOU protection
    // This ensures operations are cancelled if the permit becomes stale
    registerMcpTools(requestMcpServer, db, () => authContext, signal);

    // Check if guard signal was triggered before handling request
    if (signal.aborted) {
      if (!res.headersSent) {
        res.status(403).json({
          error: 'Execution cancelled due to session change or expiry',
          code: 'PERMIT_RENEWAL_FAILED'
        });
      }
      return;
    }

    await requestTransport.handleRequest(req, res, req.body);
  });

  // If execution failed due to permit loss, abort, or other issues, send error response
  if (!result.success) {
    // Only send response if headers haven't been sent (MCP SDK may have sent response already)
    if (!res.headersSent) {
      res.status(403).json({
        error: result.error?.code || 'DATABASE_ERROR',
        message: result.error?.message || 'Execution failed',
        activeRuntime: result.error?.activeRuntime
      });
    }
  }
});

// Global error handler (must be last)
app.use(errorHandler);

// Start server
const PORT = parseInt(process.env.PORT || '3334', 10);

initDb().then(async () => {
  setDbInstance(db);
  setDbSessionStore(db);

  // Register Founder and Council-Room as canonical communication identities
  try {
    const { createAgentService } = await import('./communication/agents.js');
    const agentService = createAgentService(db);
    agentService.registerFounder();
    agentService.registerCouncilRoom();
    console.log('🔐 Founder and Council-Room agents registered in identity registry');
  } catch (e: any) {
    if (e.message?.includes('already exists')) {
      console.log('[init] Founder/Council-Room agents already registered');
    } else {
      console.log('[init] Agent registration:', e.message);
    }
  }

  // Start scheduled cleanup tasks
    startSessionCleanupInterval();

    // Start deterministic founder nonce cleanup
    startNonceCleanupInterval();

  const bindAddress = LOCAL_MODE
    ? LOCAL_BIND_ADDRESS
    : DEVELOPMENT_MODE
      ? '127.0.0.1'
      : '0.0.0.0';
  app.listen(PORT, bindAddress, () => {
    console.log(`Server running on ${bindAddress}:${PORT} [${config.mode.toUpperCase()}${LOCAL_MODE ? ' + LOCAL' : ''}]`);
  });
});

// Graceful shutdown cleanup
process.on('SIGTERM', () => {
  stopNonceCleanupInterval();
  stopSessionCleanupInterval();
  if (db) db.close();
  process.exit(0);
});

process.on('SIGINT', () => {
  stopNonceCleanupInterval();
  stopSessionCleanupInterval();
  if (db) db.close();
  process.exit(0);
});

export default app;