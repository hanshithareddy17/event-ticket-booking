const bookingService = require('../services/bookingService');

async function bookTickets(req, res, next) {
  try {
    const booking = await bookingService.bookTickets(req.user.userId, req.params.id, req.body);
    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
}

async function addSeats(req, res, next) {
  try {
    const event = await bookingService.addSeats(req.params.id, req.body);
    res.status(200).json(event);
  } catch (err) {
    next(err);
  }
}

async function getUserBookings(req, res, next) {
  try {
    const bookings = await bookingService.getUserBookings(req.user.userId);
    res.status(200).json(bookings);
  } catch (err) {
    next(err);
  }
}

async function getUserPayments(req, res, next) {
  try {
    const payments = await bookingService.getUserPayments(req.user.userId);
    res.status(200).json(payments);
  } catch (err) {
    next(err);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const booking = await bookingService.cancelBooking(req.user.userId, req.params.id);
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
}

async function getAdminMonitoring(req, res, next) {
  try {
    const report = await bookingService.getAdminMonitoring();
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  bookTickets,
  addSeats,
  getUserBookings,
  getUserPayments,
  cancelBooking,
  getAdminMonitoring,
};