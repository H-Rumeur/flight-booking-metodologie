const format = require('../utils/format');

/**
 * Exposes session user, one-time flash notifications, route path, and formatting helpers to all templates.
 */
function createLocalsMiddleware({ googleAuthEnabled }) {
  return function attachLocals(req, res, next) {
    res.locals.user = req.session ? req.session.user || null : null;
    res.locals.currentPath = req.path;
    res.locals.googleAuthEnabled = Boolean(googleAuthEnabled);
    res.locals.format = format;

    if (req.session && req.session.flash) {
      res.locals.flash = req.session.flash;
      delete req.session.flash;
    } else {
      res.locals.flash = null;
    }

    next();
  };
}

module.exports = { createLocalsMiddleware };
