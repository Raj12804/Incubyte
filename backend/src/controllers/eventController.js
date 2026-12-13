const db = require("../config/database");

const fields = ["event_code", "name", "venue", "category", "event_date"];
function validEvent(body) {
  if (!fields.every(key => typeof body[key] === "string" && body[key].trim())) return false;
  if (body.ticket_price === undefined || !Number.isFinite(Number(body.ticket_price)) || Number(body.ticket_price) < 0) return false;
  if (!Number.isInteger(Number(body.total_seats)) || Number(body.total_seats) < 0) return false;
  return !Number.isNaN(Date.parse(body.event_date));
}
function createEvent(req, res) {
  if (!validEvent(req.body)) return res.status(400).json({ message: "Provide valid event details." });
  const b = req.body;
  try {
    const result = db.prepare(`INSERT INTO events
      (event_code,name,venue,category,event_date,ticket_price,total_seats,available_seats)
      VALUES (?,?,?,?,?,?,?,?)`)
      .run(b.event_code.trim(), b.name.trim(), b.venue.trim(), b.category.trim(),
        b.event_date, Number(b.ticket_price), Number(b.total_seats), Number(b.total_seats));
    return res.status(201).json({ message: "Event created successfully.", event: db.prepare("SELECT * FROM events WHERE id=?").get(result.lastInsertRowid) });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") return res.status(409).json({ message: "Event code already exists." });
    return res.status(500).json({ message: "Could not create event." });
  }
}
function getAllEvents(req, res) {
  const events = db.prepare("SELECT * FROM events WHERE datetime(event_date) >= datetime('now') ORDER BY event_date ASC").all();
  return res.json({ events });
}
function searchEvents(req, res) {
  const { q, category, from, to, minPrice, maxPrice } = req.query;
  const conditions = ["datetime(event_date) >= datetime('now')"];
  const params = [];
  if (q) {
    conditions.push("(name LIKE ? OR venue LIKE ? OR category LIKE ? OR event_code LIKE ?)");
    const term = `%${q}%`; params.push(term, term, term, term);
  }
  if (category) { conditions.push("category LIKE ?"); params.push(`%${category}%`); }
  if (from) { conditions.push("date(event_date) >= date(?)"); params.push(from); }
  if (to) { conditions.push("date(event_date) <= date(?)"); params.push(to); }
  if (minPrice !== undefined) {
    if (!Number.isFinite(Number(minPrice)) || Number(minPrice) < 0) return res.status(400).json({ message: "Invalid minimum price." });
    conditions.push("ticket_price >= ?"); params.push(Number(minPrice));
  }
  if (maxPrice !== undefined) {
    if (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) < 0) return res.status(400).json({ message: "Invalid maximum price." });
    conditions.push("ticket_price <= ?"); params.push(Number(maxPrice));
  }
  const events = db.prepare(`SELECT * FROM events WHERE ${conditions.join(" AND ")} ORDER BY event_date ASC`).all(...params);
  return res.json({ events });
}
function updateEvent(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: "Invalid event ID." });
  if (!validEvent(req.body)) return res.status(400).json({ message: "Provide valid event details." });
  const current = db.prepare("SELECT * FROM events WHERE id=?").get(id);
  if (!current) return res.status(404).json({ message: "Event not found." });
  const booked = current.total_seats - current.available_seats;
  const b = req.body;
  if (Number(b.total_seats) < booked) return res.status(400).json({ message: "Total seats cannot be less than seats already booked." });
  const duplicate = db.prepare("SELECT id FROM events WHERE event_code=? AND id<>?").get(b.event_code.trim(), id);
  if (duplicate) return res.status(409).json({ message: "Event code already exists." });
  db.prepare(`UPDATE events SET event_code=?,name=?,venue=?,category=?,event_date=?,ticket_price=?,total_seats=?,available_seats=? WHERE id=?`)
    .run(b.event_code.trim(), b.name.trim(), b.venue.trim(), b.category.trim(), b.event_date,
      Number(b.ticket_price), Number(b.total_seats), Number(b.total_seats) - booked, id);
  return res.json({ message: "Event updated successfully." });
}
function deleteEvent(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: "Invalid event ID." });
  const event = db.prepare("SELECT id FROM events WHERE id=?").get(id);
  if (!event) return res.status(404).json({ message: "Event not found." });
  const hasBookings = db.prepare("SELECT id FROM bookings WHERE event_id=? LIMIT 1").get(id);
  if (hasBookings) return res.status(409).json({ message: "Events with booking history cannot be deleted." });
  db.prepare("DELETE FROM events WHERE id=?").run(id);
  return res.json({ message: "Event deleted successfully." });
}
function addSeats(req, res) {
  const id = Number(req.params.id);
  const seats = Number(req.body.seats);
  if (!Number.isInteger(seats) || seats < 1) return res.status(400).json({ message: "Seats must be a positive whole number." });
  const result = db.prepare("UPDATE events SET total_seats=total_seats+?, available_seats=available_seats+? WHERE id=?").run(seats, seats, id);
  if (!result.changes) return res.status(404).json({ message: "Event not found." });
  return res.json({ message: "Seats added successfully." });
}
module.exports = { createEvent, getAllEvents, searchEvents, updateEvent, deleteEvent, addSeats };
