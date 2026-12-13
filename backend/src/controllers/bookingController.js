const db = require("../config/database");

function bookEvent(req, res) {
  const eventId = Number(req.params.id);
  const tickets = Number(req.body.tickets);
  if (!Number.isInteger(tickets) || tickets < 1) return res.status(400).json({ message: "Tickets must be a positive whole number." });
  const book = db.transaction(() => {
    const event = db.prepare("SELECT * FROM events WHERE id=?").get(eventId);
    if (!event) return { status: 404, body: { message: "Event not found." } };
    if (new Date(event.event_date).getTime() <= Date.now()) return { status: 400, body: { message: "Past events cannot be booked." } };
    if (tickets > event.available_seats) return { status: 400, body: { message: "Not enough seats available." } };
    const total = Number((event.ticket_price * tickets).toFixed(2));
    const result = db.prepare(`INSERT INTO bookings (user_id,event_id,tickets,ticket_price,total_price)
      VALUES (?,?,?,?,?)`).run(req.user.id, eventId, tickets, event.ticket_price, total);
    db.prepare("UPDATE events SET available_seats=available_seats-? WHERE id=?").run(tickets, eventId);
    return { status: 201, body: { message: "Booking confirmed.", booking: db.prepare("SELECT * FROM bookings WHERE id=?").get(result.lastInsertRowid) } };
  });
  const result = book();
  return res.status(result.status).json(result.body);
}
function getMyBookings(req, res) {
  const bookings = db.prepare(`SELECT b.*, e.event_code, e.name AS event_name, e.venue, e.event_date
    FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.user_id=? ORDER BY b.booked_at DESC`).all(req.user.id);
  return res.json({ bookings });
}
function cancelBooking(req, res) {
  const id = Number(req.params.id);
  const cancel = db.transaction(() => {
    const booking = db.prepare("SELECT * FROM bookings WHERE id=?").get(id);
    if (!booking) return { status: 404, body: { message: "Booking not found." } };
    if (booking.user_id !== req.user.id) return { status: 403, body: { message: "You can only cancel your own bookings." } };
    if (booking.status === "cancelled") return { status: 409, body: { message: "Booking has already been cancelled." } };
    const event = db.prepare("SELECT * FROM events WHERE id=?").get(booking.event_id);
    if (!event || new Date(event.event_date).getTime() <= Date.now()) return { status: 400, body: { message: "Bookings can only be cancelled before the event starts." } };
    db.prepare("UPDATE bookings SET status='cancelled' WHERE id=?").run(id);
    db.prepare("UPDATE events SET available_seats=available_seats+? WHERE id=?").run(booking.tickets, booking.event_id);
    return { status: 200, body: { message: "Booking cancelled successfully." } };
  });
  const result = cancel();
  return res.status(result.status).json(result.body);
}
module.exports = { bookEvent, getMyBookings, cancelBooking };
