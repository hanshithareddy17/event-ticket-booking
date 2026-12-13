const prisma = require('../lib/prisma');

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function createEvent(data) {
  const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable } = data;

  if (
    !eventCode ||
    !name ||
    !venue ||
    !category ||
    !dateTime ||
    ticketPrice === undefined ||
    seatsAvailable === undefined
  ) {
    throw createError('All event fields are required', 400);
  }

  if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
    throw createError('seatsAvailable must be a non-negative whole number', 400);
  }

  if (Number(ticketPrice) < 0 || Number.isNaN(Number(ticketPrice))) {
    throw createError('ticketPrice must be a valid non-negative number', 400);
  }

  const existing = await prisma.event.findUnique({
    where: { eventCode: eventCode.trim() },
  });
  if (existing) {
    throw createError(`Event code "${eventCode}" already exists`, 409);
  }

  return prisma.event.create({
    data: {
      eventCode: eventCode.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      dateTime: new Date(dateTime),
      ticketPrice,
      seatsAvailable,
    },
  });
}

async function getUpcomingEvents() {
  return prisma.event.findMany({
    where: {
      dateTime: { gt: new Date() },
    },
    orderBy: { dateTime: 'asc' },
  });
}

async function searchEvents(filters) {
  const { name, venue, category, startDate, endDate, minPrice, maxPrice } = filters;
  const where = {};

  if (name) {
    where.name = { contains: name, mode: 'insensitive' };
  }
  if (venue) {
    where.venue = { contains: venue, mode: 'insensitive' };
  }
  if (category) {
    where.category = { equals: category, mode: 'insensitive' };
  }
  if (startDate || endDate) {
    where.dateTime = {};
    if (startDate) where.dateTime.gte = new Date(startDate);
    if (endDate) where.dateTime.lte = new Date(endDate);
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.ticketPrice = {};
    if (minPrice !== undefined && minPrice !== '') where.ticketPrice.gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') where.ticketPrice.lte = Number(maxPrice);
  }

  return prisma.event.findMany({
    where,
    orderBy: { dateTime: 'asc' },
  });
}

async function updateEvent(id, data) {
  const eventId = Number(id);
  const existing = await prisma.event.findUnique({ where: { id: eventId } });
  if (!existing) {
    throw createError('Event not found', 404);
  }

  if (data.eventCode && data.eventCode.trim() !== existing.eventCode) {
    const duplicate = await prisma.event.findUnique({
      where: { eventCode: data.eventCode.trim() },
    });
    if (duplicate) {
      throw createError(`Event code "${data.eventCode}" already exists`, 409);
    }
  }

  const updateData = {};
  if (data.eventCode !== undefined) updateData.eventCode = data.eventCode.trim();
  if (data.name !== undefined) updateData.name = data.name.trim();
  if (data.venue !== undefined) updateData.venue = data.venue.trim();
  if (data.category !== undefined) updateData.category = data.category.trim();
  if (data.dateTime !== undefined) updateData.dateTime = new Date(data.dateTime);
  if (data.ticketPrice !== undefined) updateData.ticketPrice = data.ticketPrice;
  if (data.seatsAvailable !== undefined) {
    if (!Number.isInteger(data.seatsAvailable) || data.seatsAvailable < 0) {
      throw createError('seatsAvailable must be a non-negative whole number', 400);
    }
    updateData.seatsAvailable = data.seatsAvailable;
  }

  return prisma.event.update({
    where: { id: eventId },
    data: updateData,
  });
}

async function deleteEvent(id) {
  const eventId = Number(id);
  const existing = await prisma.event.findUnique({ where: { id: eventId } });
  if (!existing) {
    throw createError('Event not found', 404);
  }

  await prisma.event.delete({ where: { id: eventId } });
  return { message: 'Event deleted successfully' };
}

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
};