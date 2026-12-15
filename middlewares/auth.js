/**
 * Ensures the user has an active authenticated session.
 */
function isLoggedIn(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  if (req.session) {
    req.session.flash = { type: 'error', message: 'Veuillez vous connecter pour accéder à cette page.' };
  }
  return res.redirect('/login');
}

/**
 * Ensures the authenticated user holds the admin role.
 */
function isAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  return res.status(403).render('error', {
    statusCode: 403,
    title: 'Accès refusé',
    message: 'Cette section est strictement réservée aux administrateurs.',
  });
}

/**
 * Redirects already-authenticated users away from login/register pages.
 */
function redirectIfAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return res.redirect('/dashboard');
  }
  return next();
}

module.exports = {
  isLoggedIn,
  isAdmin,
  redirectIfAuthenticated,
};
