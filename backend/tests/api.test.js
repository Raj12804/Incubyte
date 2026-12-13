const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const db = require("../src/config/database");

let adminToken, userToken, userId, eventId;
beforeEach(() => {
  db.prepare("DELETE FROM bookings").run();
  db.prepare("DELETE FROM events").run();
  db.prepare("DELETE FROM users").run();
  const admin = db.prepare("INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)").run("Admin","admin@test.com","x","admin");
  const user = db.prepare("INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)").run("User","user@test.com","x","user");
  userId = Number(user.lastInsertRowid);
  adminToken = jwt.sign({id:Number(admin.lastInsertRowid),role:"admin"},process.env.JWT_SECRET);
  userToken = jwt.sign({id:userId,role:"user"},process.env.JWT_SECRET);
  const event = db.prepare(`INSERT INTO events(event_code,name,venue,category,event_date,ticket_price,total_seats,available_seats)
    VALUES(?,?,?,?,?,?,?,?)`).run("EVT1","Test Show","Nashik","Music","2099-10-10T19:00:00",500,20,20);
  eventId = Number(event.lastInsertRowid);
});
const auth = token => ({ Authorization: `Bearer ${token}` });

test("registers and rejects duplicate email", async () => {
  const payload = {name:"New User",email:"new@test.com",password:"password123"};
  expect((await request(app).post("/api/auth/register").send(payload)).status).toBe(201);
  expect((await request(app).post("/api/auth/register").send(payload)).status).toBe(409);
});
test("logs in with correct credentials", async () => {
  await request(app).post("/api/auth/register").send({name:"New User",email:"new@test.com",password:"password123"});
  expect((await request(app).post("/api/auth/login").send({email:"new@test.com",password:"password123"})).status).toBe(200);
});
test("lists upcoming events and searches by query", async () => {
  expect((await request(app).get("/api/events")).body.events).toHaveLength(1);
  expect((await request(app).get("/api/events/search?q=Test")).body.events).toHaveLength(1);
});
test("admin creates event and rejects duplicate code", async () => {
  const payload = {event_code:"EVT2",name:"Another",venue:"Pune",category:"Music",event_date:"2099-10-11T19:00:00",ticket_price:100,total_seats:10};
  expect((await request(app).post("/api/events").set(auth(adminToken)).send(payload)).status).toBe(201);
  expect((await request(app).post("/api/events").set(auth(adminToken)).send(payload)).status).toBe(409);
});
test("admin updates event; user is forbidden", async () => {
  const payload = {event_code:"EVT1",name:"Changed",venue:"Pune",category:"Music",event_date:"2099-10-11T19:00:00",ticket_price:700,total_seats:20};
  expect((await request(app).put(`/api/events/${eventId}`).set(auth(userToken)).send(payload)).status).toBe(403);
  expect((await request(app).put(`/api/events/${eventId}`).set(auth(adminToken)).send(payload)).status).toBe(200);
});
test("admin deletes an event with no booking history", async () => {
  expect((await request(app).delete(`/api/events/${eventId}`).set(auth(adminToken))).status).toBe(200);
});
test("booking decrements seats and stores price snapshot", async () => {
  const response = await request(app).post(`/api/events/${eventId}/book`).set(auth(userToken)).send({tickets:2});
  expect(response.status).toBe(201);
  expect(response.body.booking.total_price).toBe(1000);
  expect(db.prepare("SELECT available_seats FROM events WHERE id=?").get(eventId).available_seats).toBe(18);
});
test("rejects invalid booking quantity without changing seats", async () => {
  expect((await request(app).post(`/api/events/${eventId}/book`).set(auth(userToken)).send({tickets:0})).status).toBe(400);
  expect(db.prepare("SELECT available_seats FROM events WHERE id=?").get(eventId).available_seats).toBe(20);
});
test("shows own bookings and cancellation restores seats", async () => {
  const booking = await request(app).post(`/api/events/${eventId}/book`).set(auth(userToken)).send({tickets:3});
  const id = booking.body.booking.id;
  expect((await request(app).get("/api/bookings/me").set(auth(userToken))).body.bookings).toHaveLength(1);
  expect((await request(app).post(`/api/bookings/${id}/cancel`).set(auth(userToken))).status).toBe(200);
  expect(db.prepare("SELECT available_seats FROM events WHERE id=?").get(eventId).available_seats).toBe(20);
  expect((await request(app).post(`/api/bookings/${id}/cancel`).set(auth(userToken))).status).toBe(409);
});
test("booking cannot be cancelled by another user", async () => {
  const booking = await request(app).post(`/api/events/${eventId}/book`).set(auth(userToken)).send({tickets:1});
  const other = db.prepare("INSERT INTO users(name,email,password) VALUES(?,?,?)").run("Other","other@test.com","x");
  const token = jwt.sign({id:Number(other.lastInsertRowid),role:"user"},process.env.JWT_SECRET);
  expect((await request(app).post(`/api/bookings/${booking.body.booking.id}/cancel`).set(auth(token))).status).toBe(403);
});
test("admin can add seats", async () => {
  expect((await request(app).post(`/api/events/${eventId}/add-seats`).set(auth(adminToken)).send({seats:5})).status).toBe(200);
  expect(db.prepare("SELECT available_seats FROM events WHERE id=?").get(eventId).available_seats).toBe(25);
});
