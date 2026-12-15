const express = require('express');
const { isLoggedIn, isAdmin } = require('../middlewares/auth');

function createAdminRouter({ userModel, flightModel, reservationModel }) {
  const router = express.Router();

  router.get('/admin', isLoggedIn, isAdmin, async (req, res, next) => {
    try {
      const [totalUsers, totalFlights, totalReservations, recentReservations, users] =
        await Promise.all([
          userModel.countAll(),
          flightModel.countAll(),
          reservationModel.countAll(),
          reservationModel.findRecentAll(15),
          userModel.listAll(),
        ]);

      res.render('admin', {
        kpis: { totalUsers, totalFlights, totalReservations },
        recentReservations,
        users,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createAdminRouter };
