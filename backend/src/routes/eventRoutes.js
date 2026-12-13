const express = require('express');
const eventController = require('../controllers/eventController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// All event endpoints require authentication
router.use(authenticate);

router.get('/', eventController.getUpcomingEvents);
router.get('/search', eventController.searchEvents);
router.post('/', requireAdmin, eventController.createEvent);
router.put('/:id', requireAdmin, eventController.updateEvent);
router.delete('/:id', requireAdmin, eventController.deleteEvent);

module.exports = router;