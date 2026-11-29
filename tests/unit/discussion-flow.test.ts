// Discussion Flow Tests - Phase 3 & 4 Integration Tests
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import request from 'supertest';
import { createDatabase, DatabaseInstance, closeDatabase, setDatabaseInstance, setDbSessionStore } from '../../src/database.js';
import { generateSessionToken, startSessionCleanupInterval, stopSessionCleanupInterval } from '../../src/auth/session.js';
import { authMiddleware } from '../../src/auth/index.js';
import discussionRoutes from '../../src/api/routes/discussion.routes.js';
import { randomUUID } from 'node:crypto';

describe('Discussion Flow - Phases 3 & 4', () => {
  let db: DatabaseInstance;
  let app: express.Express;
  let server: any;
  let founderToken: string;

  before(async () => {
    // Set production auth mode for tests
    process.env.AUTH_MODE = 'production';
    process.env.SESSION_SECRET = 'test-secret-32-characters-minimum-length';

    db = createDatabase(':memory:');

    // Set the database instance for routes that import databaseInstance directly
    setDatabaseInstance(db);
    // Enable database-backed session storage for production mode
    setDbSessionStore(db);

    app = express();
    app.use(express.json());

    // Apply auth middleware before discussion routes
    app.use('/api/discussions', authMiddleware, discussionRoutes);

    server = app.listen(0);

    // Generate founder token
    const founderRes = await request(server)
      .post('/api/auth/session')
      .send({ owner_type: 'founder', owner_id: 'founder', runtime: 'claude' });
    founderToken = founderRes.body.session_token;
  });

  after(() => {
    server.close();
    closeDatabase();
  });

  describe('Discussion Creation from Founder Message', () => {
    it('should create a discussion from founder message', async () => {
      const founderMessageId = randomUUID();
      const founderContent = 'Let us begin the council discussion on the new project';

      const response = await request(server)
        .post('/api/discussions')
        .set('Authorization', `Bearer ${founderToken}`)
        .send({
          founder_message_id: founderMessageId,
          founder_message_content: founderContent,
        })
        .expect(201);

      assert.ok(response.body.data.discussion_id);
      assert.strictEqual(response.body.data.founder_message_id, founderMessageId);
      assert.strictEqual(response.body.data.status, 'pending');
    });

    it('should reject discussion creation without founder auth', async () => {
      const response = await request(server)
        .post('/api/discussions')
        .send({
          founder_message_id: randomUUID(),
          founder_message_content: 'Test',
        })
        .expect(401);

      assert.ok(response.body.code === 'AUTH_REQUIRED' || response.body.error?.includes('authentication'));
    });

    it('should require founder_message_id and founder_message_content', async () => {
      const response1 = await request(server)
        .post('/api/discussions')
        .set('Authorization', `Bearer ${founderToken}`)
        .send({ founder_message_content: 'Missing ID' })
        .expect(400);

      assert.ok(response1.body.error.includes('founder_message_id'));

      const response2 = await request(server)
        .post('/api/discussions')
        .set('Authorization', `Bearer ${founderToken}`)
        .send({ founder_message_id: randomUUID() })
        .expect(400);

      assert.ok(response2.body.error.includes('founder_message_content'));
    });
  });

  describe('Discussion State Management', () => {
    it('should get active discussion state', async () => {
      const founderMessageId = randomUUID();

      // Create discussion
      await request(server)
        .post('/api/discussions')
        .set('Authorization', `Bearer ${founderToken}`)
        .send({
          founder_message_id: founderMessageId,
          founder_message_content: 'Test discussion creation',
        });

      // Get active discussion
      const response = await request(server)
        .get('/api/discussions/active')
        .set('Authorization', `Bearer ${founderToken}`)
        .expect(200);

      assert.ok(response.body.data);
      assert.strictEqual(response.body.data.founder_message_id, founderMessageId);
      assert.ok(Array.isArray(response.body.data.participant_order));
      assert.ok(Array.isArray(response.body.data.completed_turns));
    });
  });

  describe('Discussion Start Flow', () => {
    it('should reject starting discussion without occupied seats', async () => {
      // Create discussion
      const createRes = await request(server)
        .post('/api/discussions')
        .set('Authorization', `Bearer ${founderToken}`)
        .send({
          founder_message_id: randomUUID(),
          founder_message_content: 'Starting discussion test',
        });

      const discussionId = createRes.body.data.discussion_id;
      assert.strictEqual(createRes.body.data.status, 'pending');

      // Try to start - should fail because no occupied seats with runtimes
      const startRes = await request(server)
        .post(`/api/discussions/${discussionId}/start`)
        .set('Authorization', `Bearer ${founderToken}`)
        .expect(400);

      assert.ok(startRes.body.error.includes('No occupied seats'));
    });
  });
});