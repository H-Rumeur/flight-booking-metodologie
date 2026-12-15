const express = require('express');
const bcrypt = require('bcrypt');
const passport = require('passport');
const { redirectIfAuthenticated } = require('../middlewares/auth');
const { validateRegister, validateLogin, setFlash } = require('../middlewares/validate');

function regenerateAndLogin(req, user, callback) {
  const csrfToken = req.session.csrfToken;
  req.session.regenerate((err) => {
    if (err) return callback(err);
    req.session.csrfToken = csrfToken;
    req.session.user = {
      id: user.id,
      username: user.username,
      role: user.role,
    };
    return callback(null);
  });
}

function createAuthRouter({ userModel, googleAuthEnabled }) {
  const router = express.Router();

  router.get('/login', redirectIfAuthenticated, (req, res) => {
    res.render('login', { error: null, formData: {} });
  });

  router.get('/register', redirectIfAuthenticated, (req, res) => {
    res.render('register', { error: null, formData: {} });
  });

  router.post('/register', redirectIfAuthenticated, validateRegister, async (req, res, next) => {
    const { username, password } = req.validatedUser;
    try {
      const existingUser = await userModel.findByUsername(username);
      if (existingUser) {
        return res.status(409).render('register', {
          error: 'Un compte existe déjà avec cette adresse email.',
          formData: { username },
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      // Role is always forced to 'client' on public registration to prevent privilege escalation.
      await userModel.createUser({
        username,
        password: hashedPassword,
        role: 'client',
      });

      setFlash(req, 'success', 'Compte créé avec succès. Vous pouvez maintenant vous connecter.');
      return res.redirect('/login');
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', redirectIfAuthenticated, validateLogin, async (req, res, next) => {
    const { username, password } = req.validatedLogin;
    try {
      const user = await userModel.findByUsername(username);
      if (!user) {
        return res.status(401).render('login', {
          error: 'Identifiants incorrects.',
          formData: { username },
        });
      }

      if (!user.password) {
        return res.status(400).render('login', {
          error: 'Ce compte utilise la connexion Google. Veuillez continuer avec Google.',
          formData: { username },
        });
      }

      const match = await bcrypt.compare(password, user.password);
      if (!match) {
        return res.status(401).render('login', {
          error: 'Identifiants incorrects.',
          formData: { username },
        });
      }

      return regenerateAndLogin(req, user, (err) => {
        if (err) return next(err);
        setFlash(req, 'success', `Bon retour, ${user.username} !`);
        return res.redirect('/dashboard');
      });
    } catch (err) {
      return next(err);
    }
  });

  function handleLogout(req, res, next) {
    const finishLogout = () => {
      req.session.destroy((err) => {
        if (err) return next(err);
        res.clearCookie('connect.sid');
        return res.redirect('/login');
      });
    };

    if (typeof req.logout === 'function') {
      return req.logout(finishLogout);
    }
    return finishLogout();
  }

  router.post('/logout', handleLogout);
  router.get('/logout', handleLogout);

  if (googleAuthEnabled) {
    router.get('/auth/google', passport.authenticate('google', { scope: ['email', 'profile'] }));

    router.get(
      '/auth/google/callback',
      passport.authenticate('google', { failureRedirect: '/login' }),
      (req, res, next) => {
        regenerateAndLogin(req, req.user, (err) => {
          if (err) return next(err);
          setFlash(req, 'success', 'Connexion Google réussie.');
          return res.redirect('/dashboard');
        });
      }
    );
  } else {
    router.get('/auth/google', (req, res) => {
      setFlash(req, 'error', "L'authentification Google n'est pas configurée sur cet environnement.");
      res.redirect('/login');
    });
  }

  return router;
}

module.exports = { createAuthRouter };
