// Memory Routes
// Implements: GET /api/memory, GET /api/memory/:id
// Task 005: POST /api/memory/:id/archive - Archive a memory entry

import { Router, Request, Response } from 'express';
import { listMemoryEntries, getMemoryById, archiveMemory } from '../../council/memory.js';
import { authMiddleware, requireAuth } from '../middleware/authentication.js';
import { asyncHandler, NotFoundError } from '../middleware/error-handler.js';
import { ListMemorySchema } from '../schemas/index.js';

const router = Router();
import { databaseInstance as db } from '../../database.js';

function getParamId(params: any, key: string): string {
  const val = params[key];
  return Array.isArray(val) ? val[0] : val;
}

// Apply auth middleware to all routes
router.use(authMiddleware);

// GET /api/memory - List memory entries with filters
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  const { limit, offset, owner_type, owner_id, category, archived, search } = ListMemorySchema.parse(req.query);

  const result = listMemoryEntries(db, ctx, {
    owner_type: owner_type as any,
    owner_id: owner_id as any,
    category: category as any,
    archived: archived as any,
    search: search as any,
    limit,
    offset,
  });

  // Set X-Total-Count header for pagination
  res.set('X-Total-Count', String(result.total_count));

  res.json({ entries: result.entries, total_count: result.total_count, limit, offset });
}));

// GET /api/memory/:id - Get memory entry details
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  const id = getParamId(req.params, 'id');

  if (!id) {
    throw new NotFoundError('Memory ID required');
  }

  const entry = getMemoryById(db, id);

  if (!entry) {
    throw new NotFoundError('Memory entry not found');
  }

  // Authorization check: verify user can access this memory
  const { checkMemoryAccess } = await import('../../council/operations.js');
  if (!checkMemoryAccess(ctx, entry, db)) {
    // Return 404 to avoid leaking existence of private memories
    throw new NotFoundError('Memory entry not found');
  }

  res.json({ entry });
}));

// Task 005: POST /api/memory/:id/archive - Archive a memory entry
router.post('/:id/archive', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  let id = req.params.id as string;
  if (Array.isArray(id)) {
    id = id[0];
  }

  if (!id) {
    return res.status(400).json({ error: 'Memory ID required', code: 'MEMORY_ID_REQUIRED' });
  }

  try {
    const archived = archiveMemory(db, id);
    return res.json({ entry: archived, archived: true });
  } catch (error: any) {
    if (error.message?.includes('not found')) {
      return res.status(404).json({ error: error.message, code: 'MEMORY_NOT_FOUND' });
    }
    if (error.message?.includes('access') || error.message?.includes('permission')) {
      return res.status(403).json({ error: error.message, code: 'PERMISSION_DENIED' });
    }
    return res.status(500).json({ error: error.message || 'Failed to archive memory', code: 'INTERNAL_ERROR' });
  }
}));

export default router;