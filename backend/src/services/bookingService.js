const prisma = require('../lib/prisma');

const VALID_PAYMENT_METHODS = ['CARD', 'UPI', 'NETBANKING'];

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function generateTransactionId() {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `TXN-${Date.now()}-${randomDigits}`;
}

async function bookTickets(userId, eventIdParam, { tickets, paymentMethod = 'CARD' }) {
  const eventId = Number(eventIdParam);

  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw createError('tickets must be a whole number of at least 1', 400);
  }

  const normalizedMethod = String(paymentMethod).toUpperCase();
  if (!VALID_PAYMENT_METHODS.includes(normalizedMethod)) {
    throw createError(`paymentMethod must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`, 400);
  }

  return prisma.$transaction(
    async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw createError('Event not found', 404);
      }

      if (new Date(event.dateTime) <= new Date()) {
        throw createError('Cannot book tickets for an event that has already started or passed', 400);
      }

      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        throw createError('Not enough seats available', 400);
      }

      const totalPrice = Number(event.ticketPrice) * tickets;

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'CONFIRMED',
          paymentStatus: 'PAID',
          paymentMethod: normalizedMethod,
          transactionId: generateTransactionId(),
        },
        include: {
          event: true,
        },
      });
    },
    { maxWait: 30000, timeout: 30000 }
  );
}

async function addSeats(eventIdParam, { seats }) {
  const eventId = Number(eventIdParam);

  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    throw createError('seats must be a whole number of at least 1', 400);
  }

  const existing = await prisma.event.findUnique({ where: { id: eventId } });
  if (!existing) {
    throw createError('Event not found', 404);
  }

  return prisma.event.update({
    where: { id: eventId },
    data: {
      seatsAvailable: { increment: seats },
    },
  });
}

async function getUserBookings(userId) {
  return prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
}

async function getUserPayments(userId) {
  return prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
}

async function cancelBooking(userId, bookingIdParam) {
  const bookingId = Number(bookingIdParam);

  return prisma.$transaction(
    async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw createError('Booking not found', 404);
      }

      if (booking.userId !== userId) {
        throw createError('You can only cancel your own bookings', 403);
      }

      if (booking.status === 'CANCELLED') {
        throw createError('Booking is already cancelled', 400);
      }

      if (new Date(booking.event.dateTime) <= new Date()) {
        throw createError('Cannot cancel a booking after the event has started', 400);
      }

      const updatedBooking = await tx.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED' },
        data: { status: 'CANCELLED', paymentStatus: 'REFUNDED' },
      });

      if (updatedBooking.count === 0) {
        throw createError('Booking is already cancelled', 400);
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });
    },
    { maxWait: 30000, timeout: 30000 }
  );
}

async function getAdminMonitoring() {
  const [events, bookings] = await Promise.all([
    prisma.event.findMany({
      include: { bookings: true },
      orderBy: { dateTime: 'asc' },
    }),
    prisma.booking.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        event: { select: { id: true, eventCode: true, name: true, venue: true, dateTime: true } },
      },
      orderBy: { bookedAt: 'desc' },
    }),
  ]);

  let totalRevenue = 0;
  let refundedAmount = 0;
  let totalTicketsSold = 0;
  let confirmedBookings = 0;
  let cancelledBookings = 0;

  for (const b of bookings) {
    const amount = Number(b.totalPrice);
    if (b.status === 'CONFIRMED') {
      totalRevenue += amount;
      totalTicketsSold += b.tickets;
      confirmedBookings += 1;
    } else if (b.status === 'CANCELLED') {
      refundedAmount += amount;
      cancelledBookings += 1;
    }
  }

  const eventStats = events.map((ev) => {
    const confirmed = ev.bookings.filter((b) => b.status === 'CONFIRMED');
    const ticketsSold = confirmed.reduce((sum, b) => sum + b.tickets, 0);
    const revenue = confirmed.reduce((sum, b) => sum + Number(b.totalPrice), 0);
    const totalCapacity = ticketsSold + ev.seatsAvailable;
    const occupancyRate = totalCapacity > 0 ? Math.round((ticketsSold / totalCapacity) * 100) : 0;

    return {
      id: ev.id,
      eventCode: ev.eventCode,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      dateTime: ev.dateTime,
      seatsAvailable: ev.seatsAvailable,
      ticketsSold,
      totalCapacity,
      occupancyRate,
      revenue,
    };
  });

  return {
    summary: {
      totalRevenue,
      refundedAmount,
      totalTicketsSold,
      confirmedBookings,
      cancelledBookings,
    },
    eventStats,
    recentBookings: bookings,
  };
}

module.exports = {
  bookTickets,
  addSeats,
  getUserBookings,
  getUserPayments,
  cancelBooking,
  getAdminMonitoring,
};