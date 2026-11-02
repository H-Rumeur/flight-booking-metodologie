const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../db/database')

router.get('/login',(req,res)=>{
    res.render('login',{error:null, user: null});
});

router.get('/register',(req,res)=>{
    res.render('register',{error:null, user: null});
});

// pour les inscriptions

router.post('/register',async(req,res)=>{
    const{username, password,role} = req.body;

      // Vérification que l’username est bien une adresse email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(username)) {
    return res.render('register',{error: 'mail non valido', user: null});
  }

    try{

      const checksql = 'SELECT * FROM users WHERE username = ?';
      db.get(checksql,[username], async(err,existingUser)=>{
        if(err){
          console.error(err.message);
          return res.render('register',{error: 'errore server',user: null});
        }
        if(existingUser){
          return res.render('register',{error: 'utente già esistente' , user: null});
        }
        
          const hashedpassword = await bcrypt.hash(password,10);
          // nullish
        const userRole = role ?? 'client';
        
        const sql = 'INSERT INTO users (username,password,role) VALUES (?,?,?)';
        db.run(sql,[username,hashedpassword,userRole],(err)=>{
            if(err){
                console.error('erreur ajout user', err.message);
                return res.render('register', { error: 'Errore durante la registrazione.', user: null });
            }
            console.log(`nouvel utilisateur: ${username}`);
            res.redirect('/login');
        });

      });

    }catch(err){
        console.error(err);
         res.render('register', { error: 'Errore server.', user: null });
    }
   
});

// pour les connexions 

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  // Validation du format email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(username)) {
    return res.render('login', { error: 'Adresse email invalide.', user: null });
  }

  const sql = 'SELECT * FROM users WHERE username = ?';
  db.get(sql, [username], async (err, user) => {
    if (err) {
      console.error(err.message);
      return res.render('login', { error: 'Erreur serveur.', user: null });
    }

    if (!user) {
      return res.render('login', { error: 'Utilisateur non trouvé.', user: null });
    }

    //  Vérifie si l'utilisateur s'est inscrit via Google (pas de mot de passe)
    if (!user.password) {
      return res.render('login', { 
        error: 'Ce compte utilise la connexion Google. Connectez-vous avec Google.', 
        user: null 
      });
    }

    try {
      const match = await bcrypt.compare(password, user.password);
      if (match) {
        req.session.user = {
          id: user.id,
          username: user.username,
          role: user.role
        };
        res.redirect('/dashboard');
      } else {
        return res.render('login', { error: 'Mot de passe incorrect.', user: null });
      }
    } catch (err) {
      console.error(err);
      return res.render('login', { error: 'Erreur interne du serveur.', user: null });
    }
  });
});

// pour vérifier qu'un utilisateurs est connecté

function isLoggedIn(req, res, next) {
  if (req.session.user) {
    next(); // l’utilisateur est connecté, on continue
  } else {
    res.redirect('/login'); // sinon on redirige vers login
  }
}

router.get('/dashboard', isLoggedIn, (req, res) => {
  res.render('dashboard', {user: req.session.user});
});

// pour se déconnecter

router.get('/logout', (req, res) => {
  // Supprime la session
  req.session.destroy(err => {
    if (err) {
      return res.send('Erreur lors de la déconnexion');
    }
    res.redirect('/login'); // redirige vers login après déconnexion
  });
});

// pour verifier si un utilisateur est admin ou pas 

function isAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === 'admin') {
    next(); // l’utilisateur est admin → accès autorisé
  } else {
    res.send('⚠️ Accès refusé : réservé aux administrateurs');
  }
}


router.get('/admin', isLoggedIn, isAdmin, (req, res) => {
  res.send(`<h1>Bienvenue Admin ${req.session.user.username}</h1>`);
});

module.exports = router