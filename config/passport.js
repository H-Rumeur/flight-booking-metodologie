const GoogleStrategy = require('passport-google-oauth20').Strategy;

function isConfigured(value) {
  return Boolean(value && !value.startsWith('your_google_'));
}

/**
 * Configures Passport serialization and optional Google OAuth 2.0 strategy.
 * @param {import('passport')} passport
 * @param {ReturnType<import('../models/userModel').createUserModel>} userModel
 * @returns {boolean} True when Google OAuth is enabled
 */
function configurePassport(passport, userModel) {
  const clientID = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const baseUrl = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const googleAuthEnabled = isConfigured(clientID) && isConfigured(clientSecret);

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await userModel.findById(id);
      done(null, user || false);
    } catch (err) {
      done(err);
    }
  });

  if (googleAuthEnabled) {
    passport.use(
      new GoogleStrategy(
        {
          clientID,
          clientSecret,
          callbackURL: `${baseUrl}/auth/google/callback`,
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            const email =
              profile.emails && profile.emails[0] && profile.emails[0].value
                ? profile.emails[0].value.toLowerCase()
                : null;

            if (!email) {
              return done(new Error('Aucune adresse email fournie par Google.'));
            }

            let user = await userModel.findByUsername(email);
            if (!user) {
              user = await userModel.createUser({ username: email, role: 'client' });
            }
            return done(null, user);
          } catch (err) {
            return done(err);
          }
        }
      )
    );
  }

  return googleAuthEnabled;
}

module.exports = { configurePassport };
