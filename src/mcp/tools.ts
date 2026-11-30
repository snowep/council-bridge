// MCP Tool Registration - Phase 9 Pre-Batch 3 Gate 2 Task 3
// Authoritative tool registration with Zod v4 schemas, authenticated actor context, service-layer authorization

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

// Type augmentation for AbortSignal.any (Node.js 20+ runtime feature)
declare global {
  interface AbortSignal {
    any(signals: AbortSignal[]): AbortSignal;
  }
}
import { z } from 'zod/v4';
import { DatabaseInstance } from '../database.js';
import { OperationContext, requireAuthenticated } from '../council/operations.js';
import {
  createTaskAutonomyLevel,
  listTaskAutonomyLevels,
  getTaskAutonomyLevel,
  updateTaskAutonomyLevel,
  requestExecution,
  approveExecution,
  getExecutionRequest,
  getExecutionHistory,
  listExecutionRequests,
  listApprovalRequests,
  executeExecutionRequest,
  cancelExecutionRequest
} from '../council/operations.js';
import { createAgentService } from '../communication/agents.js';
import { createMessageService } from '../communication/messages.js';
import type { RequestHandlerExtra } from '@modelcontextprotocol/sdk/shared/protocol.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

/**
 * Resolve the effective sender identity for message operations.
 * For runtime principals, use the resolved_identity (the actual operator Persona/Seat/Staff).
 * For other owner types, use the owner_id directly.
 * For seat personas, look up the persona_id from the seat to get the agent_id.
 */
function resolveMessageSender(db: DatabaseInstance, ctx: OperationContext): string {
  requireAuthenticated(ctx);

  // Founder uses their owner_id (founder)
  if (ctx.owner_type === 'founder') {
    return ctx.owner_id;
  }

  // Runtime: use resolved_identity if available (the actual operator persona/seat)
  if (ctx.owner_type === 'runtime') {
    // If we have a resolved identity (seat, staff, or division), use that
    if (ctx.resolved_identity) {
      // For seat personas, look up the persona_id from the seat
      if (ctx.resolved_identity.owner_type === 'seat') {
        const seatId = ctx.resolved_identity.owner_id;
        // Query personas table to find the persona for this seat
        const persona = db.query(
          'SELECT persona_id FROM personas WHERE seat_id = ?',
          [seatId]
        )[0] as { persona_id: string } | undefined;
        if (!persona) {
          throw new Error(`No persona found for seat ${seatId}`);
        }
        return persona.persona_id; // e.g., persona-jobs
      }
      // For staff/division, use the owner_id directly (staff_id)
      return ctx.resolved_identity.owner_id;
    }
    // Fallback: no resolved identity, deny
    throw new Error('Runtime has no resolved operator identity for messaging');
  }

  // Seat: look up persona_id from the seat
  if (ctx.owner_type === 'seat') {
    const persona = db.query(
      'SELECT persona_id FROM personas WHERE seat_id = ?',
      [ctx.owner_id]
    )[0] as { persona_id: string } | undefined;
    if (!persona) {
      throw new Error(`No persona found for seat ${ctx.owner_id}`);
    }
    return persona.persona_id;
  }

  // Staff: use owner_id directly (staff_id is the agent_id)
  if (ctx.owner_type === 'staff') {
    return ctx.owner_id;
  }

  // Division: use owner_id directly
  if (ctx.owner_type === 'division') {
    return ctx.owner_id;
  }

  throw new Error(`Cannot resolve sender identity for owner_type: ${ctx.owner_type}`);
}

// Phase 4: Discussion Tool Schemas

const GetDiscussionContextSchema = z.object({
  discussion_id: z.string().min(1).describe('ID of the discussion'),
});

const SubmitDiscussionResponseSchema = z.object({
  discussion_id: z.string().min(1).describe('ID of the discussion'),
  turn_id: z.string().min(1).describe('ID of the turn being completed'),
  response_content: z.string().min(1).describe('The response content from the runtime'),
  message_id: z.string().optional().describe('Optional message ID for the response'),
});

// Phase 1 Communication Tool Schemas (Zod v4)
const RegisterAgentSchema = z.object({
  agent_id: z.string().min(1).max(255).describe('Unique agent identifier'),
  display_name: z.string().min(1).max(255).describe('Display name for the agent'),
  runtime: z.string().min(1).max(255).describe('Runtime identifier (claude/hermes)'),
});

const SendMessageSchema = z.object({
  sender_id: z.string().min(1).max(255).describe('ID of the sending agent'),
  recipient_id: z.string().min(1).max(255).describe('ID of the recipient agent'),
  content: z.string().min(1).describe('Message content'),
  reply_to: z.string().uuid().optional().describe('Optional UUID of message being replied to'),
});

const GetMessagesSchema = z.object({
  agent_id: z.string().min(1).max(255).describe('ID of the agent to get messages for'),
  limit: z.number().int().positive().max(100).default(50).optional().describe('Maximum number of messages to return'),
});

const CheckInboxSchema = z.object({
  agent_id: z.string().min(1).max(255).describe('ID of the agent to check inbox for'),
});

const ReplyMessageSchema = z.object({
  agent_id: z.string().min(1).max(255).describe('ID of the replying agent'),
  message_id: z.string().uuid().describe('UUID of message being replied to'),
  content: z.string().min(1).describe('Reply content'),
});

const ListMessagesSchema = z.object({
  agent_id: z.string().min(1).max(255).describe('ID of the agent to list messages for'),
  limit: z.number().int().positive().max(100).default(50).optional().describe('Maximum messages to return'),
  offset: z.number().int().nonnegative().default(0).optional().describe('Number of messages to skip'),
  unreadOnly: z.boolean().default(false).optional().describe('Filter to unread messages only'),
});

const ListAgentsSchema = z.object({}).describe('No arguments required');

// Phase 7/9 Execution and Autonomy Tool Schemas
const RequestExecutionSchema = z.object({
  task_id: z.string().min(1).max(255).describe('ID of the task to execute'),
  action_description: z.string().min(1).max(2000).describe('Description of the action to execute'),
  action_payload: z.record(z.string(), z.any()).default({}).describe('Payload for the action'),
  autonomy_level: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional().describe('Autonomy level (1=queued, 2=permission_check, 3=approval_required)'),
});

const ApproveExecutionSchema = z.object({
  approval_request_id: z.string().min(1).max(255).describe('ID of the approval request'),
  approved: z.boolean().describe('Whether to approve or reject'),
  rejection_reason: z.string().optional().describe('Reason for rejection if not approved'),
});

const GetExecutionRequestSchema = z.object({
  execution_id: z.string().min(1).max(255).describe('ID of the execution request'),
});

const ListExecutionRequestsSchema = z.object({
  status: z.enum(['proposed', 'permission_check', 'approval_required', 'approved', 'rejected', 'queued', 'running', 'completed', 'failed', 'cancelled']).optional().describe('Filter by execution status'),
  autonomy_level: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional().describe('Filter by autonomy level'),
  requested_by_type: z.enum(['staff', 'division', 'founder']).optional().describe('Filter by requester type'),
  requested_by_id: z.string().optional().describe('Filter by requester ID'),
  task_id: z.string().optional().describe('Filter by task ID'),
  limit: z.number().int().positive().max(100).default(50).describe('Maximum results'),
  offset: z.number().int().nonnegative().default(0).describe('Offset for pagination'),
});

const ListApprovalRequestsSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'expired', 'cancelled']).optional().describe('Filter by approval status'),
  requested_by_type: z.enum(['staff', 'division', 'founder']).optional().describe('Filter by requester type'),
  requested_by_id: z.string().optional().describe('Filter by requester ID'),
  limit: z.number().int().positive().max(100).default(50).describe('Maximum results'),
  offset: z.number().int().nonnegative().default(0).describe('Offset for pagination'),
});

const GetExecutionHistorySchema = z.object({
  execution_id: z.string().min(1).max(255).describe('ID of the execution request'),
});

const ExecuteExecutionRequestSchema = z.object({
  execution_id: z.string().min(1).max(255).describe('ID of the execution request to execute'),
});

const CancelExecutionRequestSchema = z.object({
  execution_id: z.string().min(1).max(255).describe('ID of the execution request to cancel'),
  error_message: z.string().default('Cancelled by user').describe('Cancellation reason'),
});

const CreateTaskAutonomyLevelSchema = z.object({
  task_type: z.string().min(1).max(255).describe('Task type identifier'),
  autonomy_level: z.union([z.literal(1), z.literal(2), z.literal(3)]).describe('Autonomy level (1, 2, or 3)'),
  description: z.string().optional().describe('Optional description'),
});

const UpdateTaskAutonomyLevelSchema = z.object({
  task_type: z.string().min(1).max(255).describe('Task type identifier'),
  autonomy_level: z.union([z.literal(1), z.literal(2), z.literal(3)]).describe('New autonomy level'),
  description: z.string().optional().describe('Optional description'),
});

const GetTaskAutonomyLevelSchema = z.object({
  task_type: z.string().min(1).max(255).describe('Task type identifier'),
});

// ============================================================
// PHASE 9 BATCH 4: Deliverable Workflow Tool Schemas
// ============================================================

const CreateDeliverableDraftSchema = z.object({
  task_id: z.string().min(1).max(255).describe('Task ID'),
  content: z.string().min(1).describe('Deliverable content'),
  quality_score: z.number().int().min(0).max(100).optional().describe('Quality score (0-100)'),
});

const SubmitDeliverableSchema = z.object({
  deliverable_id: z.string().min(1).max(255).describe('Deliverable ID'),
  quality_score: z.number().int().min(0).max(100).optional().describe('Quality score (0-100)'),
});

const AssignDeliverableReviewerSchema = z.object({
  deliverable_id: z.string().min(1).max(255).describe('Deliverable ID'),
  reviewer_type: z.enum(['founder', 'council', 'division_head']).describe('Reviewer role type'),
  reviewer_id: z.string().min(1).max(255).describe('Reviewer ID'),
});

const RequestDeliverableRevisionSchema = z.object({
  deliverable_id: z.string().min(1).max(255).describe('Deliverable ID'),
  revision_notes: z.string().min(1).max(5000).describe('Revision notes'),
});

const ResubmitDeliverableSchema = z.object({
  deliverable_id: z.string().min(1).max(255).describe('Deliverable ID'),
  content: z.string().min(1).describe('Updated deliverable content'),
  quality_score: z.number().int().min(0).max(100).optional().describe('Quality score (0-100)'),
});

const ApproveDeliverableSchema = z.object({
  deliverable_id: z.string().min(1).max(255).describe('Deliverable ID'),
  quality_score: z.number().int().min(0).max(100).optional().describe('Quality score (0-100)'),
  founder_signature: z.string().optional().describe('Founder signature (required for Level 3)'),
});

const RejectDeliverableSchema = z.object({
  deliverable_id: z.string().min(1).max(255).describe('Deliverable ID'),
  rejection_reason: z.string().min(1).max(5000).describe('Rejection reason'),
});

const GetDeliverableHistorySchema = z.object({
  deliverable_id: z.string().min(1).max(255).describe('Deliverable ID'),
});

const SetQualityThresholdSchema = z.object({
  division_id: z.string().optional().describe('Division ID (optional)'),
  task_type: z.string().optional().describe('Task type (optional)'),
  min_quality_score: z.number().int().min(0).max(100).describe('Minimum quality score (0-100)'),
  requires_review: z.boolean().default(true).describe('Whether review is required'),
});

const GetQualityThresholdSchema = z.object({
  division_id: z.string().optional().describe('Division ID (optional)'),
  task_type: z.string().optional().describe('Task type (optional)'),
});

// Helper function to create MCP error responses
function mcpError(message: string, code: string = 'MCP_ERROR'): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify({ error: message, code }) }],
    isError: true,
  };
}

// Type alias for service functions that can receive abort signals
type ServiceFnWithSignal<TArgs extends Record<string, any>, TResult> = (
  db: DatabaseInstance,
  ctx: OperationContext,
  args: TArgs,
  signal: AbortSignal
) => TResult | Promise<TResult>;

// Tool handler wrapper for service-layer operations (with abort signal for TOCTOU protection)
function createToolHandler<TArgs extends Record<string, any>, TResult>(
  db: DatabaseInstance,
  getAuthContext: (req: any) => OperationContext | null | undefined,
  serviceFn: (db: DatabaseInstance, ctx: OperationContext, args: TArgs, signal?: AbortSignal) => TResult | Promise<TResult>,
  guardSignal?: AbortSignal
) {
  return async (args: TArgs, extra: RequestHandlerExtra<any, any>): Promise<CallToolResult> => {
    try {
      const req = extra.requestInfo?.headers ? { headers: extra.requestInfo.headers } : extra;
      const ctx = getAuthContext(req);
      if (!ctx) {
        return mcpError('Authentication required', 'AUTH_REQUIRED');
      }
      // Validate authentication
      requireAuthenticated(ctx);

      // Combine guard signal (from execution guard) with MCP request signal
      // Guard signal takes precedence for permit-renewal failures
      const combinedSignal = guardSignal && extra.signal ? AbortSignal.any([guardSignal, extra.signal]) : (guardSignal ?? extra.signal);

      // Check abort signal before executing protected operations
      if (combinedSignal?.aborted) {
        return mcpError('Execution cancelled due to session change or expiry', 'PERMIT_RENEWAL_FAILED');
      }

      const result = await serviceFn(db, ctx, args, combinedSignal);
      return {
        content: [{ type: 'text', text: JSON.stringify(result) }],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      const code = message.includes('Authorization') || message.includes('denied') ? 'AUTH_DENIED' : 'MCP_ERROR';
      return mcpError(message, code);
    }
  };
}

// Tool handler wrapper that includes abort signal for TOCTOU protection (P1-02)
// Tools must check signal.aborted before committing protected changes
function createToolHandlerWithSignal<TArgs extends Record<string, any>, TResult>(
  db: DatabaseInstance,
  getAuthContext: (req: any) => OperationContext | null | undefined,
  serviceFn: ServiceFnWithSignal<TArgs, TResult>,
  guardSignal?: AbortSignal
) {
  return async (args: TArgs, extra: RequestHandlerExtra<any, any>): Promise<CallToolResult> => {
    try {
      const req = extra.requestInfo?.headers ? { headers: extra.requestInfo.headers } : extra;
      const ctx = getAuthContext(req);
      if (!ctx) {
        return mcpError('Authentication required', 'AUTH_REQUIRED');
      }
      // Validate authentication
      requireAuthenticated(ctx);

      // Combine guard signal (from execution guard) with MCP request signal
      // Guard signal takes precedence for permit-renewal failures
      // Use AbortSignal.any to monitor both signals - either can trigger cancellation
      const combinedSignal = guardSignal && extra.signal ? AbortSignal.any([guardSignal, extra.signal]) : (guardSignal ?? extra.signal);

      // Check abort signal before executing protected operations
      if (combinedSignal?.aborted) {
        return mcpError('Execution cancelled due to session change or expiry', 'PERMIT_RENEWAL_FAILED');
      }

      const result = await serviceFn(db, ctx, args, combinedSignal!);
      return {
        content: [{ type: 'text', text: JSON.stringify(result) }],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      const code = message.includes('Authorization') || message.includes('denied') ? 'AUTH_DENIED' : 'MCP_ERROR';
      return mcpError(message, code);
    }
  };
}

/**
 * Register all MCP tools with the server
 * @param mcpServer - The MCP server instance
 * @param db - Database instance
 * @param getAuthContext - Function to extract auth context from request
 * @param guardSignal - Optional AbortSignal from execution guard for TOCTOU protection
 */
export function registerMcpTools(
  mcpServer: McpServer,
  db: DatabaseInstance,
  getAuthContext: (req: any) => OperationContext | null | undefined,
  guardSignal?: AbortSignal
): void {
  // Create service instances
  const agentService = createAgentService(db);
  const messageService = createMessageService(db, agentService);

  // ============================================================
  // PHASE 1: Communication Tools
  // ============================================================

  mcpServer.tool(
    'send_message',
    'Send a message to another agent',
    SendMessageSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      // Check abort signal before proceeding
      if (signal?.aborted) {
        throw new Error('Execution cancelled due to session change or expiry');
      }

      // Resolve the sender identity based on authenticated context
      const resolvedSenderId = resolveMessageSender(db, ctx);

      // SECURITY: Reject if sender_id doesn't match authenticated identity
      if (args.sender_id !== resolvedSenderId) {
        throw new Error('Sender ID must match authenticated identity for security');
      }

      return messageService.sendMessage(args);
    }, guardSignal)
  );

  mcpServer.tool(
    'get_messages',
    'Get messages for an agent',
    GetMessagesSchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      // Verify agent access - agents can only read their own messages unless founder
      if (ctx.owner_type !== 'founder' && args.agent_id !== ctx.owner_id) {
        throw new Error('Can only retrieve messages for authenticated agent');
      }
      return messageService.checkInbox(args.agent_id);
    })
  );

  mcpServer.tool(
    'list_agents',
    'List all registered agents',
    ListAgentsSchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx) => {
      // All authenticated users can list agents
      return agentService.listAgents();
    })
  );

  // register_agent - Founder only
  mcpServer.tool(
    'register_agent',
    'Register a new agent',
    RegisterAgentSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      if (ctx.owner_type !== 'founder') {
        throw new Error('Only Founder can register agents');
      }
      return agentService.registerAgent(args);
    }, guardSignal)
  );

  // check_inbox - agent can only check own inbox
  mcpServer.tool(
    'check_inbox',
    'Check inbox for an agent',
    CheckInboxSchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      if (ctx.owner_type !== 'founder' && args.agent_id !== ctx.owner_id) {
        throw new Error('Can only check inbox for authenticated agent');
      }
      return messageService.checkInbox(args.agent_id);
    })
  );

  // reply_message - only intended recipient can reply
  mcpServer.tool(
    'reply_message',
    'Reply to a message',
    ReplyMessageSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      if (ctx.owner_type !== 'founder' && args.agent_id !== ctx.owner_id) {
        throw new Error('Can only reply as authenticated agent');
      }
      return messageService.replyMessage(args);
    }, guardSignal)
  );

  // list_messages - agent can only list own messages
  mcpServer.tool(
    'list_messages',
    'List messages for an agent',
    ListMessagesSchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      if (ctx.owner_type !== 'founder' && args.agent_id !== ctx.owner_id) {
        throw new Error('Can only list messages for authenticated agent');
      }
      return messageService.listMessages({
        agent_id: args.agent_id,
        limit: args.limit ?? 50,
        offset: args.offset ?? 0,
        unread_only: args.unreadOnly ?? false
      });
    })
  );

  // ============================================================
  // PHASE 7/9: Task Autonomy Level Tools
  // ============================================================

  mcpServer.tool(
    'create_task_autonomy_level',
    'Create a task autonomy level definition (Founder only)',
    CreateTaskAutonomyLevelSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      // Founder-only operation enforced by service layer
      return createTaskAutonomyLevel(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'update_task_autonomy_level',
    'Update a task autonomy level definition (Founder only)',
    UpdateTaskAutonomyLevelSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      return updateTaskAutonomyLevel(db, ctx, args.task_type, args.autonomy_level, args.description, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'get_task_autonomy_level',
    'Get a task autonomy level definition',
    GetTaskAutonomyLevelSchema.shape,
    createToolHandler(db, getAuthContext, async (_db, _ctx, args) => {
      const result = getTaskAutonomyLevel(_db, args.task_type);
      if (!result) {
        throw new Error(`Task autonomy level for '${args.task_type}' not found`);
      }
      return result;
    })
  );

  mcpServer.tool(
    'list_task_autonomy_levels',
    'List all task autonomy level definitions',
    ListAgentsSchema.shape, // No arguments required
    createToolHandler(db, getAuthContext, async (_db, _ctx) => {
      return listTaskAutonomyLevels(_db);
    })
  );

  // ============================================================
  // PHASE 7/9: Execution Request Tools
  // ============================================================

  mcpServer.tool(
    'request_execution',
    'Request task execution (creates execution request with autonomy level)',
    RequestExecutionSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      // Authorization handled by service layer (getTaskForActor)
      return requestExecution(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'get_execution_request',
    'Get execution request by ID',
    GetExecutionRequestSchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      return getExecutionRequest(db, ctx, args);
    })
  );

  mcpServer.tool(
    'list_execution_requests',
    'List execution requests with filters',
    ListExecutionRequestsSchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      return listExecutionRequests(db, ctx, args);
    })
  );

  mcpServer.tool(
    'execute_execution_request',
    'Execute an approved/queued execution request (requester or Founder)',
    ExecuteExecutionRequestSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      return executeExecutionRequest(db, ctx, args.execution_id, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'cancel_execution_request',
    'Cancel an execution request (requester or Founder)',
    CancelExecutionRequestSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      return cancelExecutionRequest(db, ctx, args.execution_id, args.error_message, signal);
    }, guardSignal)
  );

  // ============================================================
  // PHASE 7/9: Approval Tools (Founder only)
  // ============================================================

  mcpServer.tool(
    'approve_execution',
    'Approve or reject a Level 3 execution request (Founder only)',
    ApproveExecutionSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      // Service layer enforces Founder-only
      return approveExecution(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'list_approval_requests',
    'List approval requests (Founder only)',
    ListApprovalRequestsSchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      return listApprovalRequests(db, ctx, args);
    })
  );

  // ============================================================
  // PHASE 7/9: Execution History Tools
  // ============================================================

  mcpServer.tool(
    'get_execution_history',
    'Get execution history for an execution request',
    GetExecutionHistorySchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      return getExecutionHistory(db, ctx, args);
    })
  );

  // ============================================================
  // PHASE 9 BATCH 4: Deliverable Workflow Tools
  // ============================================================

  mcpServer.tool(
    'create_deliverable_draft',
    'Create a deliverable draft',
    CreateDeliverableDraftSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      const { createDeliverableDraft } = await import('../council/task-delegation.js');
      return createDeliverableDraft(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'submit_deliverable',
    'Submit a deliverable for review',
    SubmitDeliverableSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      const { submitDeliverable } = await import('../council/task-delegation.js');
      return submitDeliverable(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'assign_deliverable_reviewer',
    'Assign a reviewer to a deliverable',
    AssignDeliverableReviewerSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      const { assignReviewer } = await import('../council/task-delegation.js');
      return assignReviewer(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'request_deliverable_revision',
    'Request revision on a deliverable',
    RequestDeliverableRevisionSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      const { requestRevision } = await import('../council/task-delegation.js');
      return requestRevision(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'resubmit_deliverable',
    'Resubmit a deliverable after revision',
    ResubmitDeliverableSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      const { resubmitDeliverable } = await import('../council/task-delegation.js');
      return resubmitDeliverable(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'approve_deliverable',
    'Approve a deliverable with HITL enforcement',
    ApproveDeliverableSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      const { approveDeliverable } = await import('../council/task-delegation.js');
      return approveDeliverable(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'reject_deliverable',
    'Reject a deliverable',
    RejectDeliverableSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      const { rejectDeliverable } = await import('../council/task-delegation.js');
      return rejectDeliverable(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'get_deliverable_history',
    'Get deliverable version history',
    GetDeliverableHistorySchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      const { getDeliverableHistory } = await import('../council/task-delegation.js');
      return getDeliverableHistory(db, ctx, args.deliverable_id);
    })
  );

  mcpServer.tool(
    'set_quality_threshold',
    'Set quality threshold (Founder only)',
    SetQualityThresholdSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      const { setQualityThreshold } = await import('../council/task-delegation.js');
      return setQualityThreshold(db, ctx, args, signal);
    }, guardSignal)
  );

  mcpServer.tool(
    'get_quality_threshold',
    'Get quality threshold configuration (Founder only)',
    GetQualityThresholdSchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      const { getQualityThresholdConfig } = await import('../council/task-delegation.js');
      return getQualityThresholdConfig(db, ctx, args.division_id, args.task_type);
    })
  );

  // ============================================================
  // Phase 4: Discussion Tools
  // ============================================================

  mcpServer.tool(
    'get_discussion_context',
    'Get discussion context for execution by a runtime',
    GetDiscussionContextSchema.shape,
    createToolHandler(db, getAuthContext, async (db, ctx, args) => {
      const { getDiscussionContextForActor } = await import('../council/discussion-orchestrator.js');
      const context = getDiscussionContextForActor(db, ctx, args.discussion_id);
      if (!context) {
        throw new Error(`Discussion ${args.discussion_id} not found or not in active turn`);
      }
      return context;
    })
  );

  mcpServer.tool(
    'submit_discussion_response',
    'Submit a response to a discussion turn',
    SubmitDiscussionResponseSchema.shape,
    createToolHandlerWithSignal(db, getAuthContext, async (db, ctx, args, signal) => {
      const { submitDiscussionResponse } = await import('../council/discussion-orchestrator.js');
      const result = await submitDiscussionResponse(db, ctx, {
        discussion_id: args.discussion_id,
        turn_id: args.turn_id,
        response_content: args.response_content,
        message_id: args.message_id
      }, signal);
      return result;
    }, guardSignal)
  );
}