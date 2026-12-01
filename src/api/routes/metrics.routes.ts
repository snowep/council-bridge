// Metrics Routes
// Implements: GET /api/metrics/throughput - Aggregated throughput from actual execution and approval events

import { Router, Request, Response } from 'express';
import { listExecutionRequests, listApprovalRequests } from '../../council/operations.js';
import { db } from '../../database.js';
import { authMiddleware, requireAuth } from '../middleware/authentication.js';
import { asyncHandler } from '../middleware/error-handler.js';

const router = Router();

// Apply auth middleware to all routes
router.use(authMiddleware);

// GET /api/metrics/throughput - Aggregated throughput from actual events
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const ctx = requireAuth(req);

    // Use Pagination schema from schemas (limit/offset only)
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    // Fetch actual execution requests
    const executionsResult = listExecutionRequests(db, ctx, {
      limit,
      offset,
    });

    // Aggregate by time buckets (24 hours, hourly intervals)
    const now = new Date();
    const bucketCount = 24; // One bucket per hour
    const executionBuckets: Map<number, number> = new Map();
    const approvalBuckets: Map<number, number> = new Map();

    // Initialize buckets
    for (let i = bucketCount - 1; i >= 0; i--) {
      const bucketTime = new Date(now.getTime() - i * 60 * 60 * 1000);
      const bucketKey = bucketTime.getTime();
      executionBuckets.set(bucketKey, 0);
      approvalBuckets.set(bucketKey, 0);
    }

    // Count actual executions per bucket
    for (const exec of executionsResult) {
      if (exec.created_at) {
        const execDate = new Date(exec.created_at);
        const hoursAgo = Math.floor((now.getTime() - execDate.getTime()) / (60 * 60 * 1000));
        if (hoursAgo >= 0 && hoursAgo < bucketCount) {
          const bucketKey = now.getTime() - hoursAgo * 60 * 60 * 1000;
          executionBuckets.set(bucketKey, (executionBuckets.get(bucketKey) || 0) + 1);
        }
      }
    }

    // Fetch approval requests for the time window
    const approvalsResult = listApprovalRequests(db, ctx, {
      limit: 100,
      offset: 0,
    });

    // Count actual approvals per bucket
    for (const approval of approvalsResult) {
      if (approval.created_at) {
        const approvalDate = new Date(approval.created_at);
        const hoursAgo = Math.floor((now.getTime() - approvalDate.getTime()) / (60 * 60 * 1000));
        if (hoursAgo >= 0 && hoursAgo < bucketCount) {
          const bucketKey = now.getTime() - hoursAgo * 60 * 60 * 1000;
          approvalBuckets.set(bucketKey, (approvalBuckets.get(bucketKey) || 0) + 1);
        }
      }
    }

    // Build data points in chronological order (oldest to newest)
    const data: { time: string; approvals: number; executions: number; timestamp: number }[] = [];
    for (let i = bucketCount - 1; i >= 0; i--) {
      const bucketTime = new Date(now.getTime() - i * 60 * 60 * 1000);
      data.push({
        time: bucketTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        approvals: approvalBuckets.get(bucketTime.getTime()) || 0,
        executions: executionBuckets.get(bucketTime.getTime()) || 0,
        timestamp: bucketTime.getTime(),
      });
    }

    res.json({ data, total_count: executionsResult.length });
  })
);

export default router;