process.env.JWT_SECRET = "test-secret-for-jest-only";
const fs = require("fs");
const path = require("path");
const dbFile = path.join(__dirname, "../database/event-ticket-booking.db");
if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
