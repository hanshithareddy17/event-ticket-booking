const eventService = require('../services/eventService');

async function createEvent(req, res, next) {
  try {
    const event = await eventService.createEvent(req.body);
    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
}

async function getUpcomingEvents(req, res, next) {
  try {
    const events = await eventService.getUpcomingEvents();
    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
}

async function searchEvents(req, res, next) {
  try {
    const events = await eventService.searchEvents(req.query);
    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const event = await eventService.updateEvent(req.params.id, req.body);
    res.status(200).json(event);
  } catch (err) {
    next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const result = await eventService.deleteEvent(req.params.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
};