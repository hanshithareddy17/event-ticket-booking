const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/me', bookingController.getUserBookings);
router.post('/:id/cancel', bookingController.cancelBooking);

module.exports = router;