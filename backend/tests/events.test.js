const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');

jest.setTimeout(20000);

let userToken;
let adminToken;

const futureDate = (daysAhead = 5) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

const pastDate = (daysAgo = 5) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('password123', 10);

  const regularUser = await prisma.user.create({
    data: {
      name: 'Regular User',
      email: 'user@example.com',
      password: hashedPassword,
      role: 'USER',
    },
  });

  const adminUser = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'ADMIN',
    },
  });

  userToken = jwt.sign(
    { userId: regularUser.id, role: regularUser.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  adminToken = jwt.sign(
    { userId: adminUser.id, role: adminUser.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Events API', () => {
  describe('Auth & Role Protection', () => {
    it('rejects unauthenticated requests to GET /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.statusCode).toBe(401);
    });

    it('rejects non-admin users from creating an event with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CONC-001',
          name: 'Rock Night',
          venue: 'City Arena',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      expect(res.statusCode).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows an admin to create a new event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONC-001',
          name: 'Rock Night',
          venue: 'City Arena',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 49.99,
          seatsAvailable: 100,
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.eventCode).toBe('CONC-001');
      expect(res.body.seatsAvailable).toBe(100);
    });

    it('rejects creating an event with a duplicate eventCode', async () => {
      const payload = {
        eventCode: 'DUP-001',
        name: 'Tech Summit',
        venue: 'Expo Center',
        category: 'conference',
        dateTime: futureDate(10),
        ticketPrice: 120,
        seatsAvailable: 200,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Another Event' });

      expect(res.statusCode).toBe(409);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events and excludes past events', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-001',
            name: 'Old Concert',
            venue: 'Old Hall',
            category: 'concert',
            dateTime: new Date(pastDate(3)),
            ticketPrice: 30,
            seatsAvailable: 50,
          },
          {
            eventCode: 'UP-001',
            name: 'Future Concert',
            venue: 'New Hall',
            category: 'concert',
            dateTime: new Date(futureDate(3)),
            ticketPrice: 60,
            seatsAvailable: 50,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('UP-001');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'SRCH-1',
            name: 'Jazz Festival',
            venue: 'Central Park',
            category: 'concert',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 40,
            seatsAvailable: 80,
          },
          {
            eventCode: 'SRCH-2',
            name: 'AI Conference',
            venue: 'Tech Hub',
            category: 'conference',
            dateTime: new Date(futureDate(15)),
            ticketPrice: 150,
            seatsAvailable: 200,
          },
        ],
      });
    });

    it('filters events by name, category, and price range', async () => {
      const res = await request(app)
        .get('/api/events/search?category=concert&maxPrice=50')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('SRCH-1');
    });

    it('filters events by venue and date range', async () => {
      const startDate = futureDate(10);
      const endDate = futureDate(20);

      const res = await request(app)
        .get(`/api/events/search?venue=Tech&startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('SRCH-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows admin to update an event and rejects duplicate eventCode on update', async () => {
      const event1 = await prisma.event.create({
        data: {
          eventCode: 'UPD-1',
          name: 'Original Name',
          venue: 'Hall A',
          category: 'theatre',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 50,
          seatsAvailable: 40,
        },
      });

      await prisma.event.create({
        data: {
          eventCode: 'UPD-2',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'sports',
          dateTime: new Date(futureDate(6)),
          ticketPrice: 70,
          seatsAvailable: 60,
        },
      });

      const updateRes = await request(app)
        .put(`/api/events/${event1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Name', ticketPrice: 65 });

      expect(updateRes.statusCode).toBe(200);
      expect(updateRes.body.name).toBe('Updated Name');

      const dupRes = await request(app)
        .put(`/api/events/${event1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'UPD-2' });

      expect(dupRes.statusCode).toBe(409);
    });

    it('allows admin to delete an event and blocks regular users', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'DEL-1',
          name: 'Temp Event',
          venue: 'Hall C',
          category: 'sports',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 25,
          seatsAvailable: 30,
        },
      });

      const userDel = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDel.statusCode).toBe(403);

      const adminDel = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDel.statusCode).toBe(200);
    });
  });
});