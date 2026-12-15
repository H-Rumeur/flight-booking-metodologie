const express = require('express');
const { isLoggedIn } = require('../middlewares/auth');
const { setFlash } = require('../middlewares/validate');

function createReservationsRouter({ flightModel, reservationModel }) {
  const router = express.Router();

  router.get('/my-reservations', isLoggedIn, async (req, res, next) => {
    try {
      const reservations = await reservationModel.findByUserId(req.session.user.id);
      res.render('myReservations', { reservations });
    } catch (err) {
      next(err);
    }
  });

  router.post('/flights/reserve/:id', isLoggedIn, async (req, res, next) => {
    const flightId = Number(req.params.id);
    const userId = req.session.user.id;

    try {
      const flight = await flightModel.findById(flightId);
      if (!flight) {
        setFlash(req, 'error', "Ce vol n'existe pas ou n'est plus disponible.");
        return res.redirect('/flights');
      }

      if (flight.status === 'Annulé') {
        setFlash(req, 'error', `Le vol ${flight.flights_number} est annulé.`);
        return res.redirect('/flights');
      }

      if (flight.reserved_count >= flight.seats) {
        setFlash(req, 'error', `Plus aucune place disponible sur le vol ${flight.flights_number}.`);
        return res.redirect('/flights');
      }

      const existing = await reservationModel.findByUserAndFlight(userId, flightId);
      if (existing) {
        setFlash(req, 'error', `Vous avez déjà réservé le vol ${flight.flights_number}.`);
        return res.redirect('/flights');
      }

      await reservationModel.create(userId, flightId);
      setFlash(
        req,
        'success',
        `Réservation confirmée pour le vol ${flight.flights_number} (${flight.departure} → ${flight.arrival}).`
      );
      return res.redirect('/my-reservations');
    } catch (err) {
      return next(err);
    }
  });

  router.post('/reservations/delete/:id', isLoggedIn, async (req, res, next) => {
    try {
      const deleted = await reservationModel.deleteByIdAndUser(
        req.params.id,
        req.session.user.id
      );
      if (deleted) {
        setFlash(req, 'success', 'Votre réservation a bien été annulée.');
      } else {
        setFlash(req, 'error', 'Réservation introuvable.');
      }
      return res.redirect('/my-reservations');
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = { createReservationsRouter };
