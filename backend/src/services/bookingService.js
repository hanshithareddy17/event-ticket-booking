const prisma = require('../lib/prisma');

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function bookTickets(userId, eventIdParam, { tickets }) {
  const eventId = Number(eventIdParam);

  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw createError('tickets must be a whole number of at least 1', 400);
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

      // Atomic conditional decrement prevents race-condition overselling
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

      // Snapshot price at booking time
      const totalPrice = Number(event.ticketPrice) * tickets;

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'CONFIRMED',
        },
        include: {
          event: true,
        },
      });
    },
    { maxWait: 10000, timeout: 15000 }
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

      // Atomic status transition prevents double-cancellation race conditions
      const updatedBooking = await tx.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED' },
        data: { status: 'CANCELLED' },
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
    { maxWait: 10000, timeout: 15000 }
  );
}

module.exports = {
  bookTickets,
  addSeats,
  getUserBookings,
  cancelBooking,
};