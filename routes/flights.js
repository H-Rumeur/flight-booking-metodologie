const express = require('express');
const { isLoggedIn, isAdmin } = require('../middlewares/auth');
const { validateFlight, ALLOWED_STATUSES, setFlash } = require('../middlewares/validate');

function createFlightsRouter({ flightModel }) {
  const router = express.Router();

  router.get('/flights', isLoggedIn, async (req, res, next) => {
    try {
      const flights = await flightModel.findAll(req.session.user.id);
      res.render('flights', { flights });
    } catch (err) {
      next(err);
    }
  });

  router.get('/flights/add', isLoggedIn, isAdmin, (req, res) => {
    res.render('addFlight', {
      errors: [],
      formData: {
        airline: 'SkyGate Air',
        price: 199,
        seats: 120,
        status: "À l'heure",
      },
      statuses: ALLOWED_STATUSES,
    });
  });

  router.post('/flights/add', isLoggedIn, isAdmin, validateFlight, async (req, res, next) => {
    if (req.flightValidationErrors.length > 0) {
      return res.status(400).render('addFlight', {
        errors: req.flightValidationErrors,
        formData: req.validatedFlight,
        statuses: ALLOWED_STATUSES,
      });
    }

    try {
      const created = await flightModel.create(req.validatedFlight);
      setFlash(req, 'success', `Vol ${created.flights_number} ajouté avec succès.`);
      return res.redirect('/flights');
    } catch (err) {
      return next(err);
    }
  });

  router.get('/flights/edit/:id', isLoggedIn, isAdmin, async (req, res, next) => {
    try {
      const flight = await flightModel.findById(req.params.id);
      if (!flight) {
        return res.status(404).render('error', {
          statusCode: 404,
          title: 'Vol introuvable',
          message: "Le vol demandé n'existe pas ou a été supprimé.",
        });
      }

      return res.render('flightEdit', {
        flight,
        errors: [],
        statuses: ALLOWED_STATUSES,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/flights/edit/:id', isLoggedIn, isAdmin, validateFlight, async (req, res, next) => {
    try {
      const existing = await flightModel.findById(req.params.id);
      if (!existing) {
        return res.status(404).render('error', {
          statusCode: 404,
          title: 'Vol introuvable',
          message: "Le vol à modifier n'existe pas.",
        });
      }

      if (req.flightValidationErrors.length > 0) {
        return res.status(400).render('flightEdit', {
          flight: {
            id: existing.id,
            flights_number: req.validatedFlight.flight_number,
            ...req.validatedFlight,
          },
          errors: req.flightValidationErrors,
          statuses: ALLOWED_STATUSES,
        });
      }

      await flightModel.update(req.params.id, req.validatedFlight);
      setFlash(req, 'success', `Vol ${req.validatedFlight.flight_number.toUpperCase()} mis à jour.`);
      return res.redirect('/flights');
    } catch (err) {
      return next(err);
    }
  });

  router.post('/flights/delete/:id', isLoggedIn, isAdmin, async (req, res, next) => {
    try {
      const deleted = await flightModel.delete(req.params.id);
      if (!deleted) {
        setFlash(req, 'error', 'Vol introuvable ou déjà supprimé.');
      } else {
        setFlash(req, 'success', 'Vol supprimé avec succès.');
      }
      return res.redirect('/flights');
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = { createFlightsRouter };
