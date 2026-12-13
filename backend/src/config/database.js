const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const directory = path.join(__dirname, "../../database");
fs.mkdirSync(directory, { recursive: true });
const db = new Database(path.join(directory, "event-ticket-booking.db"));
db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  venue TEXT NOT NULL,
  category TEXT NOT NULL,
  event_date TEXT NOT NULL,
  ticket_price REAL NOT NULL CHECK(ticket_price >= 0),
  total_seats INTEGER NOT NULL CHECK(total_seats >= 0),
  available_seats INTEGER NOT NULL CHECK(available_seats >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(available_seats <= total_seats)
);
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  event_id INTEGER NOT NULL,
  tickets INTEGER NOT NULL CHECK(tickets >= 1),
  ticket_price REAL NOT NULL,
  total_price REAL NOT NULL,
  booked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancelled')),
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(event_id) REFERENCES events(id)
);
`);
module.exports = db;
