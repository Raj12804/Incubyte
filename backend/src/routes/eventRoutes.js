const router = require("express").Router();
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { createEvent, getAllEvents, searchEvents, updateEvent, deleteEvent, addSeats } = require("../controllers/eventController");
const { bookEvent } = require("../controllers/bookingController");

router.get("/search", searchEvents);
router.get("/", getAllEvents);
router.post("/", requireAuth, requireAdmin, createEvent);
router.put("/:id", requireAuth, requireAdmin, updateEvent);
router.delete("/:id", requireAuth, requireAdmin, deleteEvent);
router.post("/:id/add-seats", requireAuth, requireAdmin, addSeats);
router.post("/:id/book", requireAuth, bookEvent);
module.exports = router;
