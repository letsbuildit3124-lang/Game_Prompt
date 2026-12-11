import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/database/seedData.js';

let mongod: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDatabase({ seedDemoUsers: true });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Authentication & Authorization', () => {
  it('registers a new learner and returns user without passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'learner1@test.edu',
      password: 'SecurePassword123!',
      displayName: 'Test Learner',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('learner1@test.edu');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.token).toBeTypeOf('string');
  });

  it('rejects duplicate email registration', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'learner1@test.edu',
      password: 'SecurePassword123!',
      displayName: 'Duplicate Learner',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects invalid password', async () => {
    const good = await request(app).post('/api/v1/auth/login').send({
      email: 'learner1@test.edu',
      password: 'SecurePassword123!',
    });
    expect(good.status).toBe(200);
    expect(good.body.data.user.displayName).toBe('Test Learner');

    const bad = await request(app).post('/api/v1/auth/login').send({
      email: 'learner1@test.edu',
      password: 'WrongPassword!',
    });
    expect(bad.status).toBe(401);
  });

  it('blocks unauthorized access to protected routes and admin routes', async () => {
    const unauth = await request(app).get('/api/v1/progress');
    expect(unauth.status).toBe(401);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'learner1@test.edu',
      password: 'SecurePassword123!',
    });
    const token = loginRes.body.data.token;

    const adminAttempt = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${token}`);
    expect(adminAttempt.status).toBe(403);
  });
});
