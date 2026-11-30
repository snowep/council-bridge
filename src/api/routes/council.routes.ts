// Council Routes
// Implements: GET /api/council/seats, GET /api/council/personas, GET /api/council/meetings

import { Router, Request, Response } from 'express';
import { listMeetings } from '../../council/meetings.js';
import { getActiveConstitution } from '../../council/divisions.js';
import { authMiddleware, requireAuth } from '../middleware/authentication.js';
import { asyncHandler } from '../middleware/error-handler.js';
import { ListMeetingsSchema } from '../schemas/index.js';
import { databaseInstance as db } from '../../database.js';

const router = Router();

// Apply auth middleware to all routes
router.use(authMiddleware);

// GET /api/council/seats - List all council seats with their real occupant persona
router.get('/seats', asyncHandler(async (req: Request, res: Response) => {
  requireAuth(req);

  const stmt = db.db.prepare(`
    SELECT cs.seat_id,
           cs.name,
           cs.status,
           cs.is_founder,
           cs.description,
           p.persona_id,
           p.name as occupant_name,
           p.description as occupant_description,
           p.traits as occupant_traits
    FROM council_seats cs
    LEFT JOIN personas p ON p.seat_id = cs.seat_id
    ORDER BY cs.seat_id
  `);

  const seats = stmt.all();

  res.json({
    seats: seats.map((s: any) => ({
      seat_id: s.seat_id,
      name: s.name,
      status: s.status,
      is_founder: Boolean(s.is_founder),
      description: s.description,
      persona: s.persona_id ? {
        persona_id: s.persona_id,
        name: s.occupant_name,
        description: s.occupant_description,
        traits: s.occupant_traits,
      } : null,
    }))
  });
}));

// GET /api/council/personas - List canonical council personas joined to seats
router.get('/personas', asyncHandler(async (req: Request, res: Response) => {
  requireAuth(req);

  const rows = db.query(`
    SELECT p.persona_id,
           p.seat_id,
           p.name,
           p.description,
           p.traits,
           cs.status as seat_status,
           cs.is_founder as seat_is_founder
    FROM personas p
    JOIN council_seats cs ON cs.seat_id = p.seat_id
    ORDER BY p.name
  `);

  res.json({
    data: rows.map((r: any) => ({
      persona_id: r.persona_id,
      seat_id: r.seat_id,
      name: r.name,
      description: r.description,
      traits: r.traits,
      seat_status: r.seat_status,
      seat_is_founder: Boolean(r.seat_is_founder),
    }))
  });
}));

// GET /api/council/meetings - Alias for meetings list
router.get('/meetings', asyncHandler(async (req: Request, res: Response) => {
  requireAuth(req);
  const { limit, offset } = ListMeetingsSchema.parse(req.query);

  const meetings = listMeetings(db);

  res.json({ meetings, limit, offset });
}));

// GET /api/council/constitution - Get active constitution
router.get('/constitution', asyncHandler(async (req: Request, res: Response) => {
  requireAuth(req);

  const constitution = getActiveConstitution(db);

  if (!constitution) {
    return res.status(404).json({ error: 'No active constitution found', code: 'NOT_FOUND' });
  }

  res.json({ data: constitution });
}));

// GET /api/council/runtime-assignments - Get council runtime persona assignments
router.get('/runtime-assignments', asyncHandler(async (req: Request, res: Response) => {
  requireAuth(req);

  const claudeAssignments = db.query('SELECT * FROM runtime_personas WHERE runtime = ?', ['claude']) as any[];
  const hermesAssignments = db.query('SELECT * FROM runtime_personas WHERE runtime = ?', ['hermes']) as any[];

  const assignments = [
    ...claudeAssignments.map((a: any) => ({ runtime: 'claude', persona_id: a.persona_id })),
    ...hermesAssignments.map((a: any) => ({ runtime: 'hermes', persona_id: a.persona_id })),
  ];

  res.json({ data: assignments });
}));

export default router;