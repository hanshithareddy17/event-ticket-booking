require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const prisma = require('../src/lib/prisma');

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@eventbooking.com' },
    update: {},
    create: {
      name: 'System Admin',
      email: 'admin@eventbooking.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  const daysFromNow = (days) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const sampleEvents = [
    {
      eventCode: 'CONC-101',
      name: 'Midnight Jazz Live',
      venue: 'City Symphony Hall',
      category: 'concert',
      dateTime: daysFromNow(7),
      ticketPrice: 45.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CONF-202',
      name: 'Full-Stack Engineering Summit',
      venue: 'Tech Convention Center',
      category: 'conference',
      dateTime: daysFromNow(14),
      ticketPrice: 120.0,
      seatsAvailable: 250,
    },
    {
      eventCode: 'SPRT-303',
      name: 'Championship Finals',
      venue: 'National Stadium',
      category: 'sports',
      dateTime: daysFromNow(21),
      ticketPrice: 75.0,
      seatsAvailable: 500,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seeded Admin (admin@eventbooking.com / admin123) and sample events.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });