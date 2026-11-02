require('dotenv').config();
//importiamo il modulo Express
const express = require('express');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('./db/database');
const path = require('path');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);

// import des routes
const userRoutes = require('./routes/user')
const flightRoutes = require('./routes/flight');

// On crée notre application Express
const app = express();
const PORT = 3000;



app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// gestion des sessions avec sqlite
app.use(session({
    store: new SQLiteStore({db: 'sessions.sqlite', dir: './db'}), // ou sont stockées les données
    secret: 'uneClefSecretPourSession', // clé secrète pour sécuriser les sessions
    resave: false,// ne pas réécrire la session si elle n'a pas changée 
    saveUninitialized: false, // ne pas créer de session vide 
    cookie: {maxAge: 1000*60*60} // durée de vie d'une session 1h
}));

// initialisation de passport
app.use(passport.initialize());
app.use(passport.session());


app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Servir les fichiers statiques (CSS, images)
app.use(express.static(path.join(__dirname, 'public')));

// Route principale : quand on va sur '/', on renvoie un message
app.get('/',(req,res)=>{
    res.render('index');
});

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: 'http://localhost:3000/auth/google/callback'
},
function (accessToken, refreshToken, profile, done) {
  const email = profile.emails[0].value;

  db.get('SELECT * FROM users WHERE username = ?', [email], (err, user) => {
    if (err) return done(err);

    if (user) {
      return done(null, user);
    } else {
      // Crée un nouvel utilisateur
      const sql = 'INSERT INTO users (username, role) VALUES (?, ?)';
      db.run(sql, [email, 'client'], function (err) {
        if (err) return done(err);

        db.get('SELECT * FROM users WHERE id = ?', [this.lastID], (err, newUser) => {
          if (err) return done(err);
          return done(null, newUser);
        });
      });
    }
  });
}));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => done(err, user));

});

// Démarrer l'auth Google
app.get('/auth/google', passport.authenticate('google', { scope: ['email', 'profile'] }));

// Callback après authentification
app.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {

    const user = req.user;

    // sauvegarder la session manuellement
    req.session.user = {
        id: user.id,
        username:user.username,
        role: user.role
    };

    console.log(`connexion google réussie`)
    res.redirect('/dashboard');
  }
);


// Déconnexion
app.get('/logout', (req, res) => {
  req.logout(() => {
    req.session.destroy();
    res.redirect('/');
  });
});



app.use('/', userRoutes)
app.use('/', flightRoutes);

// On démarre le serveur
app.listen(PORT,()=>{
console.log(`server avviato su http://localhost:${PORT}`);
});


