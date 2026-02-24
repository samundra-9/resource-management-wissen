const express = require('express');
const router = express.Router();

const bookingController = require('../controllers/bookingController');

router.post('/book', bookingController.bookSeat);
router.post('/release', bookingController.releaseSeat);
router.post('/check-in', bookingController.checkIn);
router.get('/availability', bookingController.getAvailability);
router.get('/my-bookings', bookingController.getMyBookings);

module.exports = router;
