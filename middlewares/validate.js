const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FLIGHT_NUMBER_REGEX = /^[A-Za-z0-9-]{2,12}$/;
const ALLOWED_STATUSES = ["À l'heure", 'Embarquement', 'Retardé', 'Annulé'];

function setFlash(req, type, message) {
  if (req.session) {
    req.session.flash = { type, message };
  }
}

function validateRegister(req, res, next) {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const confirmPassword = req.body.confirmPassword;

  const renderError = (error) =>
    res.status(400).render('register', {
      error,
      formData: { username },
    });

  if (!EMAIL_REGEX.test(username)) {
    return renderError('Veuillez saisir une adresse email valide.');
  }

  if (password.length < 8) {
    return renderError('Le mot de passe doit contenir au moins 8 caractères.');
  }

  if (confirmPassword !== undefined && password !== String(confirmPassword)) {
    return renderError('Les mots de passe ne correspondent pas.');
  }

  req.validatedUser = {
    username: username.toLowerCase(),
    password,
  };
  return next();
}

function validateLogin(req, res, next) {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');

  const renderError = (error) =>
    res.status(400).render('login', {
      error,
      formData: { username },
    });

  if (!EMAIL_REGEX.test(username)) {
    return renderError('Adresse email invalide.');
  }

  if (!password) {
    return renderError('Veuillez saisir votre mot de passe.');
  }

  req.validatedLogin = {
    username: username.toLowerCase(),
    password,
  };
  return next();
}

function validateFlight(req, res, next) {
  const flight_number = String(req.body.flight_number || '').trim();
  const airline = String(req.body.airline || 'SkyGate Air').trim();
  const departure = String(req.body.departure || '').trim();
  const arrival = String(req.body.arrival || '').trim();
  const departure_time = String(req.body.departure_time || '').trim();
  const arrival_time = String(req.body.arrival_time || '').trim();
  const price = Number(req.body.price ?? 199);
  const seats = Number(req.body.seats ?? 120);
  const status = String(req.body.status || "À l'heure").trim();

  const errors = [];

  if (!FLIGHT_NUMBER_REGEX.test(flight_number)) {
    errors.push('Le numéro de vol doit contenir entre 2 et 12 caractères alphanumériques (ex: AF124).');
  }
  if (airline.length < 2 || airline.length > 60) {
    errors.push('Le nom de la compagnie doit contenir entre 2 et 60 caractères.');
  }
  if (departure.length < 2 || departure.length > 60) {
    errors.push('Le lieu de départ est invalide.');
  }
  if (arrival.length < 2 || arrival.length > 60) {
    errors.push("Le lieu d'arrivée est invalide.");
  }
  if (departure && arrival && departure.toUpperCase() === arrival.toUpperCase()) {
    errors.push("La ville de départ et la ville d'arrivée doivent être différentes.");
  }

  const depDate = new Date(departure_time);
  const arrDate = new Date(arrival_time);
  if (Number.isNaN(depDate.getTime()) || Number.isNaN(arrDate.getTime())) {
    errors.push('Les dates de départ et d’arrivée sont obligatoires.');
  } else if (arrDate <= depDate) {
    errors.push("L'heure d'arrivée doit être postérieure à l'heure de départ.");
  }

  if (!Number.isFinite(price) || price <= 0 || price > 100000) {
    errors.push('Le prix doit être un montant positif valide.');
  }
  if (!Number.isInteger(seats) || seats < 1 || seats > 1000) {
    errors.push('Le nombre de places doit être un entier entre 1 et 1000.');
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    errors.push('Le statut du vol sélectionné est invalide.');
  }

  req.validatedFlight = {
    flight_number,
    airline,
    departure,
    arrival,
    departure_time,
    arrival_time,
    price,
    seats,
    status,
  };
  req.flightValidationErrors = errors;

  return next();
}

module.exports = {
  ALLOWED_STATUSES,
  setFlash,
  validateRegister,
  validateLogin,
  validateFlight,
};
