const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { getMyBookings, cancelBooking } = require("../controllers/bookingController");
router.get("/me", requireAuth, getMyBookings);
router.post("/:id/cancel", requireAuth, cancelBooking);
module.exports = router;
