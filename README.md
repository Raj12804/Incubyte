# Event Ticket Booking System

A web-based event ticket booking application where users can browse
events, book tickets, and manage their bookings. Administrators can
create and manage events and update ticket availability.

## Repository

GitHub: https://github.com/Raj12804/Incubyte

## Tech Stack

### Frontend

-   React
-   Vite
-   Tailwind CSS
-   HTML5 and CSS3

### Backend

-   Node.js
-   Express.js
-   SQLite
-   better-sqlite3
-   JWT authentication
-   bcrypt for password hashing

### Testing

-   Jest
-   Supertest

## User Roles

### Normal User

-   Register and log in.
-   Browse upcoming events.
-   Search and filter events.
-   View event information and ticket availability.
-   Book tickets.
-   View personal bookings.
-   Cancel eligible bookings.

### Admin

-   Create events.
-   Update event details.
-   Delete events when permitted.
-   Add seats to existing events.
-   Manage event availability.

## Features

-   User registration and login.
-   JWT-based authentication.
-   Role-based access for normal users and administrators.
-   Event listing and search.
-   Event filtering by name, venue, category, date and price.
-   Ticket booking with availability validation.
-   Booking history for logged-in users.
-   Booking cancellation with seat restoration.
-   Persistent storage using SQLite.

## Project Structure

``` text
Incubyte/
├── backend/
│   ├── database/
│   ├── routes/
│   ├── middleware/
│   ├── tests/
│   ├── .env
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
├── prompts/
├── screenshots/
├── .gitignore
└── README.md
```

The tree is a high-level overview. The `.env` file is created locally
and must not be committed.

## Getting Started

### Prerequisites

-   Node.js
-   npm
-   Git

### 1. Clone the repository

``` bash
git clone https://github.com/Raj12804/Incubyte.git
cd Incubyte
```

### 2. Set up the backend

``` bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

``` env
PORT=5000
JWT_SECRET=your_private_secret
```

Use a fresh, strong secret for your environment. Do not commit the
`.env` file.

Start the backend:

``` bash
npm run dev
```

The backend is expected to run at `http://localhost:5000`.

### 3. Set up the frontend

Open a second terminal from the project root:

``` bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

## API Endpoints

  Method   Endpoint                      Description
  -------- ----------------------------- ------------------------------------
  POST     `/api/auth/register`          Register a user
  POST     `/api/auth/login`             Log in
  GET      `/api/events`                 List events
  GET      `/api/events/search`          Search and filter events
  POST     `/api/events`                 Create an event (Admin)
  PUT      `/api/events/:id`             Update an event (Admin)
  DELETE   `/api/events/:id`             Delete an event (Admin)
  POST     `/api/events/:id/add-seats`   Add seats (Admin)
  POST     `/api/events/:id/book`        Book tickets
  GET      `/api/bookings/me`            View the logged-in user's bookings
  POST     `/api/bookings/:id/cancel`    Cancel a booking

## Admin Account Setup

Newly registered accounts are created as normal users. For local
development, register an account and update its role in the SQLite
database.

Example SQL:

``` sql
UPDATE users
SET role = 'admin'
WHERE email = 'your-admin-email@example.com';
```

After changing the role, log out and log in again to receive a fresh
authentication token. Do not put demo passwords or real credentials in
this repository.

## Booking Rules

-   Event codes must be unique.
-   The requested ticket quantity must be a positive integer.
-   Users cannot book more tickets than are available.
-   Bookings cannot be made for past events.
-   The booking record stores the ticket price at the time of booking.
-   Users can cancel only their own eligible bookings.
-   A booking cannot be cancelled more than once.
-   Cancellation restores the corresponding number of available seats.
-   Events with booking history cannot be deleted.
-   Event capacity cannot be reduced below the number of tickets already
    booked.

## Running Tests

From the backend directory:

``` bash
npm test
```

The backend test suite uses Jest and Supertest.

## Test-Driven Development

The assessment emphasizes the Red-Green-Refactor approach:

1.  Write a test for the expected behaviour.
2.  Implement the smallest change needed to make the test pass.
3.  Refactor while keeping the tests passing.

Describe the actual tests and development process accurately when
submitting the project. Do not claim test coverage or a complete TDD
history unless supported by your test suite and Git history.

## AI Usage

ChatGPT was used as a supporting tool during development. It helped with
understanding the assessment requirements, discussing application
structure and API design, troubleshooting setup issues, explaining
implementation concepts, and preparing documentation.

AI assistance was used as a learning and problem-solving aid. The
implementation should be reviewed and understood by the project author.

## Screenshots and Development Prompts

The `screenshots/` directory should contain genuine screenshots of the
working application.

The `prompts/` directory should contain the relevant, unedited AI
conversation history required by the assessment. A placeholder file is
not a substitute for the actual conversation export.

Only add real screenshots and genuine conversation exports. Do not
create illustrative evidence or claim that missing files are included.

## Future Improvements

-   Add automated frontend tests.
-   Improve booking confirmation and notification functionality.
-   Add pagination for event listings.
-   Improve deployment and production configuration.

## Author

Developed as part of the Incubyte Event Ticket Booking System
assessment.
