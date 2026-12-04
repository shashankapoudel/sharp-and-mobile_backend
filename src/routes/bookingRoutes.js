// const express = require("express");

// const router = express.Router();

// const { createBooking } = require("../controllers/BookingController");

// router.post("/create", createBooking);

// module.exports = router;

const express = require("express");
const router = express.Router();

const {
  createBooking,
  getAvailability,
} = require("../controllers/BookingController");

// Check Square availability for both barbers.
router.post("/availability", getAvailability);

// Create a booking with an available barber.
router.post("/create", createBooking);

module.exports = router;
