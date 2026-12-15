const express = require('express');
const { isLoggedIn } = require('../middlewares/auth');

function createIndexRouter({ flightModel, reservationModel, userModel }) {
  const router = express.Router();

  router.get('/', async (req, res, next) => {
    try {
      const flights = await flightModel.findAll(
        req.session && req.session.user ? req.session.user.id : null
      );
      res.render('index', {
        flightCount: flights.length,
        featuredFlights: flights.slice(0, 3),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/dashboard', isLoggedIn, async (req, res, next) => {
    try {
      const userId = req.session.user.id;
      const isAdminUser = req.session.user.role === 'admin';

      const [totalFlights, myReservationsCount, myReservations] = await Promise.all([
        flightModel.countAll(),
        reservationModel.countByUser(userId),
        reservationModel.findByUserId(userId),
      ]);

      let adminStats = null;
      if (isAdminUser) {
        const [totalUsers, totalReservations] = await Promise.all([
          userModel.countAll(),
          reservationModel.countAll(),
        ]);
        adminStats = { totalUsers, totalReservations };
      }

      res.render('dashboard', {
        stats: {
          totalFlights,
          myReservationsCount,
          adminStats,
        },
        nextFlight: myReservations[0] || null,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createIndexRouter };
