const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db_name = path.join(__dirname,'aeroport.db');

// on crée un fichier sqlite "aeroport.db" dans le dossier db
const db = new sqlite3.Database(db_name,(err)=>{
    if(err){
        console.error('Erreur ouverture DB: ', err.message);
    }else{
        console.log('connexion réussi à SQlite');

        // creation de la table utilisateurs si elle n'existe pas encore

        db.run(`CREATE TABLE IF NOT EXISTS users(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT,
            role TEXT DEFAULT 'client')`, (err)=>{
                if(err){
                    console.error('erreur création de table: ', err.message);
                }else{
                    console.log('tabella users pronta');
                }
        });

        db.run(`CREATE TABLE IF NOT EXISTS flights(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            flights_number TEXT,
            departure TEXT,
            arrival TEXT,
            departure_time TEXT,
            arrival_time TEXT)`,(err)=>{
                if(err){
                    console.error('erreur de création de la table flights', err.message);
                }
                else{
                    console.log('Table flights pronta');
                }
            });

        db.run(`CREATE TABLE IF NOT EXISTS reservations(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            flight_id INTEGER,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id),
            FOREIGN KEY(flight_id) REFERENCES flights(id) )`,(err)=>{
                if(err){
                    console.error('erreur serveur: ',err.message);
                }
                console.log('table reservations pronta');
            });
    }
});

module.exports = db;