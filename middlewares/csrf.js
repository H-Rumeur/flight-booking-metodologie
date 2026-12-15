const crypto = require('crypto');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Generates and verifies synchronizer CSRF tokens stored in the user's session.
 */
function csrfProtection(req, res, next) {
  if (!req.session) {
    return next(new Error('Session middleware must be configured before CSRF protection.'));
  }

  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }

  res.locals.csrfToken = req.session.csrfToken;

  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const submittedToken =
    (req.body && req.body._csrf) ||
    req.get('x-csrf-token') ||
    '';

  const expectedBuf = Buffer.from(req.session.csrfToken, 'utf8');
  const submittedBuf = Buffer.from(String(submittedToken), 'utf8');

  if (
    expectedBuf.length === 0 ||
    expectedBuf.length !== submittedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, submittedBuf)
  ) {
    return res.status(403).render('error', {
      statusCode: 403,
      title: 'Session expirée ou requête invalide',
      message: 'Le jeton de sécurité (CSRF) est invalide ou expiré. Veuillez réessayer.',
    });
  }

  return next();
}

module.exports = { csrfProtection };
