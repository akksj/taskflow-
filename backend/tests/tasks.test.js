const request = require('supertest');
const mongoose = require('mongoose');
const { app, server } = require('../server');
const User = require('../models/User');
const Board = require('../models/Board');
const Column = require('../models/Column');
const Task = require('../models/Task');

const TEST_DB = process.env.MONGO_URI_TEST || process.env.MONGO_URI;

let ownerToken;
let otherToken;
let boardId;
let todoColId;
let inProgressColId;
let taskId;

beforeAll(async () => {
  await mongoose.connect(TEST_DB, { serverSelectionTimeoutMS: 5000 });
  await User.deleteMany({ email: /tasktest[12]@taskflow/ });

  const res1 = await request(app).post('/api/auth/register').send({
    name: 'Task Owner',
    email: 'tasktest1@taskflow.com',
    password: 'password123',
  });
  ownerToken = res1.body.data.token;

  const res2 = await request(app).post('/api/auth/register').send({
    name: 'Other User',
    email: 'tasktest2@taskflow.com',
    password: 'password123',
  });
  otherToken = res2.body.data.token;

  const boardRes = await request(app)
    .post('/api/boards')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ title: 'Task Test Board' });

  boardId = boardRes.body.data.board._id;
  todoColId = boardRes.body.data.columns[0]._id;
  inProgressColId = boardRes.body.data.columns[1]._id;
});

afterAll(async () => {
  await Task.deleteMany({ boardId });
  await Column.deleteMany({ boardId });
  await Board.deleteMany({ _id: boardId });
  await User.deleteMany({ email: /tasktest[12]@taskflow/ });
  await mongoose.connection.close();
  server.close();
});

describe('Columns & Tasks API', () => {
  it('should create a column on a board', async () => {
    const res = await request(app)
      .post(`/api/boards/${boardId}/columns`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Backlog' });

    expect(res.status).toBe(201);
    expect(res.body.data.column.title).toBe('Backlog');
  });

  it('should prevent unauthorized user from creating a task on someone else board', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({
        title: 'Unauthorized Task',
        boardId,
        columnId: todoColId,
      });

    expect(res.status).toBe(403);
  });

  it('should create a task in To Do column', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Build Kanban UI',
        description: 'Implement dnd-kit drag and drop',
        boardId,
        columnId: todoColId,
        priority: 'high',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.task.title).toBe('Build Kanban UI');
    taskId = res.body.data.task._id;
  });

  it('should update task details', async () => {
    const res = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Build Kanban UI v2', priority: 'urgent' });

    expect(res.status).toBe(200);
    expect(res.body.data.task.title).toBe('Build Kanban UI v2');
    expect(res.body.data.task.priority).toBe('urgent');
  });

  it('should move task to In Progress column using transaction', async () => {
    const res = await request(app)
      .patch(`/api/tasks/${taskId}/move`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ targetColumnId: inProgressColId, newPosition: 0 });

    expect(res.status).toBe(200);
    expect(res.body.data.task.columnId).toBe(inProgressColId);
    expect(res.body.data.task.position).toBe(0);
  });

  it('should prevent unauthorized user from deleting task', async () => {
    const res = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(res.status).toBe(403);
  });

  it('should delete task', async () => {
    const res = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
