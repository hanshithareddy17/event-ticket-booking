const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');

beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/auth/register', () => {
  it('registers a new user and returns a JWT token without exposing password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toMatchObject({
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects registration with an already registered email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate',
      email: 'alice@example.com',
      password: 'password456',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toBeDefined();
  });

  it('rejects registration when required fields are missing', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'incomplete@example.com',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});