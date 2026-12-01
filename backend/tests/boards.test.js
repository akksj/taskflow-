const request = require('supertest');
const mongoose = require('mongoose');
const { app, server } = require('../server');
const User = require('../models/User');
const Board = require('../models/Board');

const TEST_DB = process.env.MONGO_URI_TEST || process.env.MONGO_URI;

let authToken;
let boardId;

beforeAll(async () => {
  await mongoose.connect(TEST_DB, { serverSelectionTimeoutMS: 5000 });
  // Create test user and login
  await User.deleteMany({ email: /boardtest@taskflow/ });
  const res = await request(app).post('/api/auth/register').send({
    name: 'Board Tester',
    email: 'boardtest@taskflow.com',
    password: 'password123',
  });
  authToken = res.body.data.token;
});

afterAll(async () => {
  await User.deleteMany({ email: /boardtest@taskflow/ });
  await Board.deleteMany({ title: /Test Board/ });
  await mongoose.connection.close();
  server.close();
});

describe('Board API', () => {
  describe('POST /api/boards', () => {
    it('should create a new board with default columns', async () => {
      const res = await request(app)
        .post('/api/boards')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ title: 'Test Board', description: 'A test board' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.board.title).toBe('Test Board');
      expect(res.body.data.columns).toHaveLength(4);
      expect(res.body.data.columns.map((c) => c.title)).toContain('To Do');
      boardId = res.body.data.board._id;
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/boards')
        .send({ title: 'Test Board' });
      expect(res.status).toBe(401);
    });

    it('should reject short title', async () => {
      const res = await request(app)
        .post('/api/boards')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ title: 'A' });
      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/boards', () => {
    it('should return all boards for the user', async () => {
      const res = await request(app)
        .get('/api/boards')
        .set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.boards)).toBe(true);
    });
  });

  describe('GET /api/boards/:id', () => {
    it('should return board with columns and tasks', async () => {
      const res = await request(app)
        .get(`/api/boards/${boardId}`)
        .set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.board._id).toBe(boardId);
      expect(Array.isArray(res.body.data.columns)).toBe(true);
    });
  });

  describe('PUT /api/boards/:id', () => {
    it('should update board title', async () => {
      const res = await request(app)
        .put(`/api/boards/${boardId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ title: 'Test Board Updated' });
      expect(res.status).toBe(200);
      expect(res.body.data.board.title).toBe('Test Board Updated');
    });
  });

  describe('DELETE /api/boards/:id', () => {
    it('should delete a board and its columns/tasks', async () => {
      const res = await request(app)
        .delete(`/api/boards/${boardId}`)
        .set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
