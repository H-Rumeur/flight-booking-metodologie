require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const passport = require('passport');

const { defaultDb } = require('./db/database');
const { createUserModel } = require('./models/userModel');
const { createFlightModel } = require('./models/flightModel');
const { createReservationModel } = require('./models/reservationModel');
const { configurePassport } = require('./config/passport');
const { csrfProtection } = require('./middlewares/csrf');
const { createLocalsMiddleware } = require('./middlewares/locals');

const { createIndexRouter } = require('./routes/index');
const { createAuthRouter } = require('./routes/auth');
const { createFlightsRouter } = require('./routes/flights');
const { createReservationsRouter } = require('./routes/reservations');
const { createAdminRouter } = require('./routes/admin');

function createApp(options = {}) {
  const db = options.db || defaultDb;
  const userModel = createUserModel(db);
  const flightModel = createFlightModel(db);
  const reservationModel = createReservationModel(db);

  const app = express();

  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  const sessionSecret = process.env.SESSION_SECRET || 'dev-only-fallback-secret-change-in-env';
  const sessionConfig = {
    secret: options.sessionSecret || sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 4,
    },
  };

  if (options.sessionStore !== undefined) {
    if (options.sessionStore) {
      sessionConfig.store = options.sessionStore;
    }
  } else {
    sessionConfig.store = new SQLiteStore({ db: 'sessions.sqlite', dir: path.join(__dirname, 'db') });
  }

  app.use(session(sessionConfig));

  const googleAuthEnabled = configurePassport(passport, userModel);
  app.use(passport.initialize());
  app.use(passport.session());

  app.use(createLocalsMiddleware({ googleAuthEnabled }));
  app.use(csrfProtection);

  app.use('/', createIndexRouter({ flightModel, reservationModel, userModel }));
  app.use('/', createAuthRouter({ userModel, googleAuthEnabled }));
  app.use('/', createFlightsRouter({ flightModel }));
  app.use('/', createReservationsRouter({ flightModel, reservationModel }));
  app.use('/', createAdminRouter({ userModel, flightModel, reservationModel }));

  app.use((req, res) => {
    res.status(404).render('error', {
      statusCode: 404,
      title: 'Page introuvable',
      message: "La page que vous recherchez n'existe pas ou a été déplacée.",
    });
  });

  app.use((err, req, res, next) => {
    if (process.env.NODE_ENV !== 'test') {
      console.error(err);
    }
    res.status(err.status || 500).render('error', {
      statusCode: err.status || 500,
      title: 'Erreur interne',
      message: 'Une erreur inattendue est survenue. Veuillez réessayer.',
    });
  });

  return { app, db };
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const { app, db } = createApp();
  db.ready
    .then(() => {
      app.listen(PORT, () => {
        console.log(`SkyGate Portal running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize database:', err);
      process.exit(1);
    });
}

module.exports = { createApp };
