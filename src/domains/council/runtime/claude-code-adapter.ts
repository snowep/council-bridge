// Domains: Claude Code adapter — readiness polling, installation + auth checks,
// and explicit usability verification. Refactored per ADR: isUsable() never spawns
// claude; verifyUsability() is an explicit, cached action only.
// P1-01: Separate subprocess execution timeout from HTTP wait timeout.
// Add startExecution() / getExecutionStatus() for async execution with polling.

import * as fs from "node:fs";
import * as path from "node:path";
import { spawn } from "node:child_process";
import crypto from "node:crypto";

import { CLAUDE_CLI } from "../../../runtime/claude-code-runtime";

// --- Timeout constants -----------------------------------------------------

/** Subprocess timeout for actual claude -p spawn (120s cold-start allowance). */
export const EXECUTION_TIMEOUT_MS = 120 * 1000

/** HTTP wait timeout for blocking calls (30s — avoids HTTP 504 on cold start). */
export const HTTP_WAIT_TIMEOUT_MS = 30 * 1000

// --- Execution state tracking ----------------------------------------------

export type ExecutionStatus = "queued" | "running" | "completed" | "failed" | "timeout"

export interface ExecutionRecord {
  executionId: string
  status: ExecutionStatus
  input: string
  result?: { success: boolean; output?: string; error?: string }
  startedAt: number
  completedAt?: number
  errorMessage?: string
}

// Module-level execution registry so execution status persists across polls
const executions = new Map<string, ExecutionRecord>()

/**
 * Start an asynchronous claude execution. Returns immediately with an execution ID.
 * The subprocess runs independently with EXECUTION_TIMEOUT_MS (120s).
 * Clients poll /api/council/executions/:id/status using getExecutionStatus().
 */
export function startExecution(input: string): string {
  const executionId = crypto.randomBytes(16).toString("hex")
  const now = Date.now()

  executions.set(executionId, {
    executionId,
    status: "queued",
    input,
    startedAt: now,
  })

  // Spawn subprocess independently — not awaited by this function
  const proc = spawn(CLAUDE_CLI, ["-p", input], {
    stdio: ["ignore", "pipe", "pipe"],
  })

  let output = ""
  let error = ""
  let settled = false

  const settle = (status: ExecutionStatus, result?: ExecutionRecord["result"], errorMessage?: string) => {
    if (settled) return
    settled = true
    const record = executions.get(executionId)
    if (record) {
      record.status = status
      record.result = result
      record.completedAt = Date.now()
      if (errorMessage) record.errorMessage = errorMessage
      executions.set(executionId, record)
    }
  }

  proc.stdout?.on("data", (d) => {
    output += d.toString()
  })
  proc.stderr?.on("data", (d) => {
    error += d.toString()
  })

  proc.on("close", (code) => {
    const success = code === 0 && !error.includes("ERROR")
    settle("completed", { success, output, error })
  })

  proc.on("error", (err) => {
    settle("failed", undefined, err.message)
  })

  // Subprocess timeout — kills the process but does NOT mark execution as failed
  // for HTTP purposes; the client can still poll and see timeout status.
  setTimeout(() => {
    if (!settled) {
      proc.kill()
      settle("timeout", undefined, "Subprocess exceeded execution timeout")
    }
  }, EXECUTION_TIMEOUT_MS)

  return executionId
}

/**
 * Get the status of a previously started execution.
 * Returns null if executionId is not found.
 */
export function getExecutionStatus(executionId: string): ExecutionRecord | null {
  return executions.get(executionId) ?? null
}

/**
 * Clean up old execution records (older than maxAgeMs).
 * Call periodically to prevent memory growth.
 */
export function cleanupExecutions(maxAgeMs: number = 60 * 60 * 1000): void {
  const cutoff = Date.now() - maxAgeMs
  for (const [id, record] of executions.entries()) {
    if (record.completedAt && record.completedAt < cutoff) {
      executions.delete(id)
    }
  }
}

// --- Adapter class --------------------------------------------------------

/**
 * Responsibilities:
 *  - isUsable(): installation + authentication checks only (NO claude spawn)
 *  - verifyUsability(): explicit one-time verification; caches result as executionReady
 *  - executionReady: boolean | null, cached across status polls
 *  - lastVerificationAt: timestamp of last explicit verification
 *  - startExecution(): async execution returning execution ID (P1-01)
 *  - getExecutionStatus(): poll execution status (P1-01)
 */
export class ClaudeCodeAdapter {
  // --- Cached state -------------------------------------------------------

  executionReady: boolean | null = null; // null = uninitialized, true = verified, false = failed
  lastVerificationAt: number = 0;

  // --- isUsable: installation + auth only -------------------------------

  /**
   * Returns true only if ALL three checks pass:
   *   1. Claude CLI binary exists at the resolved path
   *   2. Config.json is present and parseable with valid apiKey + sessionToken
   *   3. Authentication valid (API key / token present + well-formed)
   *
   * Never launches claude — completes in <50ms.
   */
  async isUsable(): Promise<boolean> {
    return (await this.isInstallationValid()) && (await this.isAuthenticated());
  }

  // --- Helper: check installation (binary + config) -----------------------

  /**
   * Installation check: Claude CLI binary exists AND config.json is valid.
   * Never launches claude.
   */
  async isInstallationValid(): Promise<boolean> {
    const binaryExists = await this.checkClaudeBinaryExists();
    if (!binaryExists) return false;
    return await this.checkConfigValid();
  }

  // --- Helper: check authentication ---------------------------------------

  /**
   * Authentication check: CLAUDE_API_TOKEN env var present + well-formed.
   * Never launches claude.
   */
  async isAuthenticated(): Promise<boolean> {
    return await this.checkAuthValid();
  }

  // --- Helper: check claude binary exists -------------------------------

  private async checkClaudeBinaryExists(): Promise<boolean> {
    return new Promise((resolve) => {
      fs.access(CLAUDE_CLI, (err) => {
        resolve(err ? false : true);
      });
    });
  }

  // --- Helper: check config is valid ------------------------------------

  private async checkConfigValid(): Promise<boolean> {
    // Resolution strategy:
    // CLAUDE_CONFIG_DIR env var -> .claude/config.json relative to that
    // fallback -> <homedir>/.claude/config.json
    const configDir = process.env.CLAUDE_CONFIG_DIR
      ? path.resolve(process.env.CLAUDE_CONFIG_DIR)
      : path.join(os_homedir(), ".claude");

    const configPath = path.join(configDir, "config.json");
    try {
      const content = await fs.promises.readFile(configPath, "utf8");
      const config = JSON.parse(content);
      return !!(config.apiKey && config.sessionToken);
    } catch {
      return false;
    }
  }

  // --- Helper: check auth credentials are well-formed ------------------

  private async checkAuthValid(): Promise<boolean> {
    const token = process.env.CLAUDE_API_TOKEN;
    return !!(token && token.length > 10); // basic sanity check: >10 chars
  }

  // --- verifyUsability: explicit only ----------------------------------

  /**
   * Runs claude -p "Hello" once to verify actual model execution.
   * Result is cached as executionReady. Subsequent calls within the
   * 5-minute freshness window return the cached result without spawning
   * a new process.
   *
   * This is NOT called on every status poll — it is an explicit, user-
   * initiated action only.
   */
  async verifyUsability(): Promise<boolean> {
    // If already verified and cache is fresh (within 5 minutes), return cached
    if (this.executionReady !== null && this.isCacheFresh()) {
      return this.executionReady;
    }

    try {
      // Execute ONLY when explicitly called — claude -p "Hello"
      const result = await this.executeClaudeProof("Hello");
      this.executionReady = result.success;
      this.lastVerificationAt = Date.now();
      return this.executionReady;
    } catch (error) {
      this.executionReady = false;
      return false;
    }
  }

  // --- Cache freshness check -------------------------------------------

  private isCacheFresh(): boolean {
    return Date.now() - this.lastVerificationAt < 5 * 60 * 1000; // 5 minutes
  }

  // --- Execute claude proof (for explicit verification only) ----------

  private async executeClaudeProof(
    input: string,
  ): Promise<{ success: boolean }> {
    return new Promise((resolve) => {
      const proc = spawn(CLAUDE_CLI, ["-p", input], {
        stdio: ["ignore", "pipe", "pipe"],
      });

      let output = "";
      let error = "";

      proc.stdout?.on("data", (d) => {
        output += d.toString();
      });
      proc.stderr?.on("data", (d) => {
        error += d.toString();
      });

      proc.on("close", (code) => {
        // Consider success if claude exits cleanly (exit code 0)
        // and output does not contain an ERROR marker
        const success = code === 0 && !error.includes("ERROR");
        resolve({ success });
      });

      proc.on("error", (err) => {
        resolve({ success: false });
      });

      // Subprocess timeout — separate from HTTP wait timeout
      // If this fires, the process is killed but the caller is not blocked
      setTimeout(() => {
        proc.kill();
        resolve({ success: false });
      }, EXECUTION_TIMEOUT_MS);
    });
  }
}

// --- Homedir helper (Node 20+ fallback) -------------------------------

const os_homedir = () => {
  try {
    return require("node:os").homedir();
  } catch {
    // Fallback for older Node environments
    const { homedir } = require("node:os");
    return homedir();
  }
};

// --- Module-level singleton ------------------------------------------------

/**
 * Singleton adapter instance so that executionReady and lastVerificationAt
 * persist across consecutive status-poll requests (as required by the ADR:
 * "executionReady cached and preserved across 10+ consecutive polls").
 */
export const claudeCodeAdapter = new ClaudeCodeAdapter();
