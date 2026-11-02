const express = require('express');
const router = express.Router();
const db = require('../db/database');
const {isLoggedIn,isAdmin} = require('./middlewares');

// listes des vols disponibles visibles par tous les utilisateurs 

router.get('/flights',isLoggedIn,(req,res)=>{
    const sql = 'SELECT * FROM flights';
    db.all(sql,[],(err,flights)=>{
        if(err) return res.send('erreur serveur');
        res.render('flights',{flights, user: req.session.user })
    });
});

// formulaire pour ajouter des vols (admin seulement)

router.get('/flights/add', isLoggedIn, isAdmin, (req, res) => {
  res.render('addFlight',{user: req.session.user});
});

// POST pour ajouter un vol (admin seulement)

router.post('/flights/add',isLoggedIn,isAdmin,(req,res)=>{
    const {flight_number,departure,arrival,departure_time,arrival_time} = req.body;
    const sql = 'INSERT INTO flights (flights_number, departure, arrival, departure_time, arrival_time) VALUES (?, ?, ?, ?, ?)';

    db.run(sql,[flight_number,departure,arrival,departure_time,arrival_time], err=>{
        if(err){
            console.error('erreur ajout de vol',err.message);
            return res.send('erreur serveur');
        } 
        res.redirect('/flights')
    });
});


// formulaire pour modifier un vol (admin)

router.get('/flights/edit/:id',isLoggedIn,isAdmin,(req,res)=>{
    const sql = 'SELECT * FROM flights WHERE id = ?';
    
    db.get(sql,[req.params.id],(err,flight)=>{
        if(err){
            console.error(err.message);
            return res.send('erreur serveur');
        }
        res.render('flightEdit',{flight, user: req.session.user});
    });
});

// pour modifier un vol (admin)

router.post('/flights/edit/:id',isLoggedIn,isAdmin,(req,res)=>{
    const { flight_number, departure, arrival, departure_time, arrival_time } = req.body;

    const sql =`UPDATE flights 
               SET flights_number = ?, departure = ?, arrival = ?, departure_time = ?, arrival_time = ?
               WHERE id = ?`;

    db.run(sql,[flight_number, departure, arrival, departure_time, arrival_time, req.params.id],(err)=>{
        if (err) {
            console.error(err.message);
            return res.send("Erreur serveur");
        }
        res.redirect('/flights');
    });
});

router.post('/flights/delete/:id', isLoggedIn, isAdmin, (req, res) => {
  const sql = 'DELETE FROM flights WHERE id = ?';
  db.run(sql, [req.params.id], (err) => {
    if (err) return res.status(500).send("Erreur serveur : " + err.message);
    res.redirect('/flights');
  });
});

// pour afficher les vols réservés

router.get('/my-reservations', isLoggedIn, (req, res) => {
  const userId = req.session.user.id;
  const sql = `
    SELECT r.id, f.flights_number, f.departure, f.arrival, f.departure_time, f.arrival_time
    FROM reservations r
    JOIN flights f ON r.flight_id = f.id
    WHERE r.user_id = ?`;
  
  db.all(sql, [userId], (err, reservations) => {
    if (err) {
      console.error(err.message);
      return res.send("Erreur serveur");
    }
    res.render('myReservations', { reservations, user: req.session.user });
  });
});

// pour la reservations de vols 

router.post('/flights/reserve/:id', isLoggedIn, (req, res) => {
  const flightId = req.params.id;
  const userId = req.session.user.id;

  const checkSql = 'SELECT * FROM reservations WHERE user_id = ? AND flight_id = ?';
  db.get(checkSql, [userId, flightId], (err, row) => {
    if (err) {
      console.error(err.message);
      return res.send("Erreur serveur");
    }
    if (row) {
      // Déjà réservé
      return res.send("Vous avez déjà réservé ce vol !");
    }

    const insertSql = 'INSERT INTO reservations (user_id, flight_id) VALUES (?, ?)';
    db.run(insertSql, [userId, flightId], (err) => {
      if (err) {
        console.error(err.message);
        return res.send("Erreur serveur");
      }
      res.redirect('/my-reservations');
    });
  });
});


// pour annuler une réservation

router.post('/reservations/delete/:id', isLoggedIn, (req, res) => {
  const reservationId = req.params.id;
  const userId = req.session.user.id;

  const sql = "DELETE FROM reservations WHERE id = ? AND user_id = ?";
  db.run(sql, [reservationId, userId], (err) => {
    if (err) {
      console.error(err.message);
      return res.send("Erreur serveur");
    }
    res.redirect('/my-reservations');
  });
});

module.exports = router