const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');

jest.setTimeout(25000);

let userToken;
let adminToken;
let event;

const futureDate = (daysAhead = 5) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);

beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('password123', 10);

  const user = await prisma.user.create({
    data: { name: 'Alice', email: 'alice@example.com', password: hashedPassword, role: 'USER' },
  });
  const admin = await prisma.user.create({
    data: { name: 'Admin', email: 'admin@example.com', password: hashedPassword, role: 'ADMIN' },
  });

  userToken = jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
  adminToken = jwt.sign({ userId: admin.id, role: admin.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

  event = await prisma.event.create({
    data: {
      eventCode: 'MON-001',
      name: 'Tech Expo',
      venue: 'Main Arena',
      category: 'conference',
      dateTime: futureDate(7),
      ticketPrice: 100.0,
      seatsAvailable: 50,
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Ticket Monitoring & Payments API', () => {
  it('stores paymentMethod and transactionId on booking and marks REFUNDED on cancel', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2, paymentMethod: 'UPI' });

    expect(bookRes.statusCode).toBe(201);
    expect(bookRes.body.paymentMethod).toBe('UPI');
    expect(bookRes.body.paymentStatus).toBe('PAID');
    expect(bookRes.body.transactionId).toMatch(/^TXN-/);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.paymentStatus).toBe('REFUNDED');
  });

  it('returns user payment history at GET /api/bookings/payments', async () => {
    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3, paymentMethod: 'CARD' });

    const res = await request(app)
      .get('/api/bookings/payments')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      paymentMethod: 'CARD',
      paymentStatus: 'PAID',
      tickets: 3,
    });
    expect(Number(res.body[0].totalPrice)).toBe(300);
  });

  it('blocks non-admin users from GET /api/admin/monitoring with 403', async () => {
    const res = await request(app)
      .get('/api/admin/monitoring')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(403);
  });

  it('returns ticket monitoring KPIs, per-event stats, and recent bookings for admin', async () => {
    const b1 = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2, paymentMethod: 'CARD' });

    const b2 = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1, paymentMethod: 'UPI' });

    // Cancel the second booking
    await request(app)
      .post(`/api/bookings/${b2.body.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    const res = await request(app)
      .get('/api/admin/monitoring')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.summary).toMatchObject({
      totalRevenue: 200,
      refundedAmount: 100,
      totalTicketsSold: 2,
      confirmedBookings: 1,
      cancelledBookings: 1,
    });
    expect(res.body.eventStats).toHaveLength(1);
    expect(res.body.eventStats[0].ticketsSold).toBe(2);
    expect(res.body.recentBookings).toHaveLength(2);
  });
});