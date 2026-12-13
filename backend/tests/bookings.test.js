const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');

jest.setTimeout(25000);

let user1Token;
let user2Token;
let adminToken;
let upcomingEvent;
let pastEvent;

const futureDate = (daysAhead = 5) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);

const pastDate = (daysAgo = 5) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('password123', 10);

  const user1 = await prisma.user.create({
    data: { name: 'Alice', email: 'alice@example.com', password: hashedPassword, role: 'USER' },
  });
  const user2 = await prisma.user.create({
    data: { name: 'Bob', email: 'bob@example.com', password: hashedPassword, role: 'USER' },
  });
  const admin = await prisma.user.create({
    data: { name: 'Admin', email: 'admin@example.com', password: hashedPassword, role: 'ADMIN' },
  });

  user1Token = jwt.sign({ userId: user1.id, role: user1.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
  user2Token = jwt.sign({ userId: user2.id, role: user2.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
  adminToken = jwt.sign({ userId: admin.id, role: admin.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

  upcomingEvent = await prisma.event.create({
    data: {
      eventCode: 'BOOK-001',
      name: 'Live Symphony',
      venue: 'Grand Hall',
      category: 'concert',
      dateTime: futureDate(5),
      ticketPrice: 50.0,
      seatsAvailable: 10,
    },
  });

  pastEvent = await prisma.event.create({
    data: {
      eventCode: 'PAST-999',
      name: 'Old Show',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: pastDate(2),
      ticketPrice: 40.0,
      seatsAvailable: 10,
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Bookings & Seat Management API', () => {
  describe('POST /api/events/:id/book', () => {
    it('books tickets, deducts seats, and snapshots totalPrice', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(res.statusCode).toBe(201);
      expect(res.body.tickets).toBe(3);
      expect(Number(res.body.totalPrice)).toBe(150);
      expect(res.body.status).toBe('CONFIRMED');

      // Verify seats were deducted
      const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(updatedEvent.seatsAvailable).toBe(7);

      // Verify later price change does not alter existing booking's totalPrice
      await prisma.event.update({ where: { id: upcomingEvent.id }, data: { ticketPrice: 99.0 } });
      const savedBooking = await prisma.booking.findUnique({ where: { id: res.body.id } });
      expect(Number(savedBooking.totalPrice)).toBe(150);
    });

    it('rejects invalid ticket counts (0, negative, float) without changing seats', async () => {
      for (const invalid of [0, -2, 1.5, 'two']) {
        const res = await request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: invalid });

        expect(res.statusCode).toBe(400);
      }

      const unchanged = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(unchanged.seatsAvailable).toBe(10);
    });

    it('rejects booking when requested tickets exceed available seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 11 });

      expect(res.statusCode).toBe(400);
      const unchanged = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(unchanged.seatsAvailable).toBe(10);
    });

    it('rejects booking for an event whose date has already passed', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });

      expect(res.statusCode).toBe(400);
    });

    it('prevents overselling when multiple users book remaining seats concurrently', async () => {
      // 10 seats available; two users simultaneously request 7 tickets each
      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: 7 }),
        request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${user2Token}`)
          .send({ tickets: 7 }),
      ]);

      const statuses = [res1.statusCode, res2.statusCode].sort();
      expect(statuses).toEqual([201, 400]);

      const finalEvent = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(finalEvent.seatsAvailable).toBe(3);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and blocks regular users', async () => {
      const userRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/add-seats`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ seats: 20 });
      expect(userRes.statusCode).toBe(403);

      const adminRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 20 });
      expect(adminRes.statusCode).toBe(200);
      expect(adminRes.body.seatsAvailable).toBe(30);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings', async () => {
      await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].tickets).toBe(2);
    });

    it('cancels own booking, restores seats, and blocks double cancellation', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.id;

      // First cancellation succeeds
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(cancelRes.statusCode).toBe(200);
      expect(cancelRes.body.status).toBe('CANCELLED');

      const restoredEvent = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(restoredEvent.seatsAvailable).toBe(10);

      // Second cancellation is rejected
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(secondCancel.statusCode).toBe(400);
    });

    it('prevents cancelling another user booking', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      const res = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.statusCode).toBe(403);
    });

    it('prevents cancelling a booking after the event has started', async () => {
      const booking = await prisma.booking.create({
        data: {
          userId: (await prisma.user.findUnique({ where: { email: 'alice@example.com' } })).id,
          eventId: pastEvent.id,
          tickets: 2,
          totalPrice: 80.0,
          status: 'CONFIRMED',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.statusCode).toBe(400);
    });
  });
});