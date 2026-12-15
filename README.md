# ✈️ SkyGate — Flight Booking Portal

A server-rendered web application for managing airport flights and passenger reservations,
built with **Node.js, Express 5, EJS and SQLite**.
Developed as a university project (Bachelor's in Computer Science, University of Eastern Piedmont).

> The user interface is in French.

## Features

**For passengers**
- Sign up and log in with a username and password, or with a **Google account** (OAuth 2.0)
- Browse all scheduled flights with airline, route, times, price, status and remaining seats
- Book a flight in one click: cancelled flights, full flights and duplicate bookings are refused
- View and cancel your own reservations from *My reservations*

**For administrators**
- Add, edit and delete flights (number, airline, route, times, price, seats, status)
- Supervision dashboard: user, flight and reservation counts, latest reservations and user list
- Deleting a flight automatically removes its reservations (cascading foreign key)

**Security**
- Passwords hashed with **bcrypt**
- **CSRF protection** on every state-changing request
- Session ID regenerated at login (prevents session fixation), sessions stored in SQLite
- Role-based access control: public registration always creates a `client`, admin pages return `403`
- Server-side validation of all forms (e.g. arrival must be after departure)
- Security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`), `X-Powered-By` disabled

## Tech stack

| Layer | Technology |
|---|---|
| Server | Node.js, Express 5 |
| Views | EJS templates with shared partials |
| Database | SQLite (`sqlite3`), schema created and migrated at startup |
| Auth | Passport (Google OAuth 2.0), `express-session` + `connect-sqlite3`, bcrypt |
| Tests | Node's built-in test runner (`node --test`) |

## Project structure

```
app.js              App factory: middleware, routers, error handling
config/passport.js  Google OAuth strategy
db/database.js      SQLite connection, schema and migrations
models/             Data access: users, flights, reservations
routes/             auth, flights, reservations, admin, index
middlewares/        Authentication / roles, CSRF, validation, view locals
views/              EJS pages and partials (navbar, flash messages…)
public/             CSS, client-side JS, images
tests/              Integration tests
```

## Getting started

**Requirements:** Node.js 20 or later.

```bash
git clone https://github.com/H-Rumeur/flight-booking-metodologie.git
cd flight-booking-metodologie
npm install
cp .env.example .env    # then set SESSION_SECRET
npm start
```

The app runs on <http://localhost:3000>. The SQLite database (`db/aeroport.db`) is created automatically
on first start.

### Configuration (`.env`)

| Variable | Description |
|---|---|
| `PORT` | HTTP port (default `3000`) |
| `SESSION_SECRET` | Long random string used to sign session cookies |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional — Google login is disabled when they are not set |
| `BASE_URL` | Public URL of the app, used for the Google OAuth callback |

### Creating an administrator

Public sign-up always creates a passenger account. To give a user admin rights,
register normally and then update the role in the database:

```bash
sqlite3 db/aeroport.db "UPDATE users SET role = 'admin' WHERE username = 'your_username';"
```

## Tests

```bash
npm test
```

The integration tests run the full app against an in-memory SQLite database and cover page rendering,
CSRF rejection, forced `client` role on registration, admin-only access, the booking/cancellation
flow with cascading deletes, and flight form validation.
