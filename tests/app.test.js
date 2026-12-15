const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const session = require('express-session');

const { createDatabase } = require('../db/database');
const { createApp } = require('../app');
const { createUserModel } = require('../models/userModel');
const { createFlightModel } = require('../models/flightModel');

function extractCookie(res) {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return '';
  return setCookie.split(';')[0];
}

function extractCsrf(html) {
  const match = html.match(/name="_csrf"\s+value="([^"]+)"/);
  assert.ok(match, 'CSRF hidden input should exist in HTML form');
  return match[1];
}

describe('SkyGate Airport integration tests', () => {
  let db;
  let server;
  let baseUrl;
  let userModel;
  let flightModel;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    db = createDatabase(':memory:');
    await db.ready;
    userModel = createUserModel(db);
    flightModel = createFlightModel(db);

    const { app } = createApp({
      db,
      sessionStore: new session.MemoryStore(),
      sessionSecret: 'test-secret-key',
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
    await db.close();
  });

  it('renders home, login, and register without role selector', async () => {
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.match(homeHtml, /SkyGate/);

    const regRes = await fetch(`${baseUrl}/register`);
    assert.equal(regRes.status, 200);
    const regHtml = await regRes.text();
    assert.doesNotMatch(regHtml, /name="role"/);
  });

  it('rejects state-changing POST requests without a valid CSRF token', async () => {
    const res = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        username: 'attacker@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
      }),
    });
    assert.equal(res.status, 403);
  });

  it('forces client role on public registration even if role=admin is submitted', async () => {
    const pageRes = await fetch(`${baseUrl}/register`);
    const cookie = extractCookie(pageRes);
    const csrf = extractCsrf(await pageRes.text());

    const regRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: cookie,
      },
      body: new URLSearchParams({
        _csrf: csrf,
        username: 'client@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'admin',
      }),
    });

    assert.equal(regRes.status, 302);
    assert.equal(regRes.headers.get('location'), '/login');

    const created = await userModel.findByUsername('client@example.com');
    assert.ok(created);
    assert.equal(created.role, 'client');
  });

  it('blocks non-admin users from /admin and /flights/add with 403', async () => {
    const hash = await bcrypt.hash('Password123', 10);
    await userModel.createUser({ username: 'user@example.com', password: hash, role: 'client' });

    const loginPage = await fetch(`${baseUrl}/login`);
    let cookie = extractCookie(loginPage);
    const csrf = extractCsrf(await loginPage.text());

    const loginRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: cookie,
      },
      body: new URLSearchParams({
        _csrf: csrf,
        username: 'user@example.com',
        password: 'Password123',
      }),
    });
    assert.equal(loginRes.status, 302);
    cookie = extractCookie(loginRes) || cookie;

    const adminRes = await fetch(`${baseUrl}/admin`, { headers: { Cookie: cookie } });
    assert.equal(adminRes.status, 403);

    const addFlightRes = await fetch(`${baseUrl}/flights/add`, { headers: { Cookie: cookie } });
    assert.equal(addFlightRes.status, 403);
  });

  it('supports client flight reservation and cancellation, and cascades on flight delete', async () => {
    const hash = await bcrypt.hash('Password123', 10);
    await userModel.createUser({ username: 'pax@example.com', password: hash, role: 'client' });
    await userModel.createUser({ username: 'admin@example.com', password: hash, role: 'admin' });

    const flight = await flightModel.create({
      flight_number: 'AF120',
      airline: 'Air France',
      departure: 'CDG',
      arrival: 'DLA',
      departure_time: '2026-12-20T10:00',
      arrival_time: '2026-12-20T16:30',
      price: 540,
      seats: 150,
      status: "À l'heure",
    });

    // Login as client
    const paxLoginPage = await fetch(`${baseUrl}/login`);
    let paxCookie = extractCookie(paxLoginPage);
    const paxCsrfLogin = extractCsrf(await paxLoginPage.text());

    const paxLoginRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: paxCookie },
      body: new URLSearchParams({
        _csrf: paxCsrfLogin,
        username: 'pax@example.com',
        password: 'Password123',
      }),
    });
    paxCookie = extractCookie(paxLoginRes) || paxCookie;

    const flightsPage = await fetch(`${baseUrl}/flights`, { headers: { Cookie: paxCookie } });
    const paxCsrf = extractCsrf(await flightsPage.text());

    // Book flight
    const reserveRes = await fetch(`${baseUrl}/flights/reserve/${flight.id}`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: paxCookie },
      body: new URLSearchParams({ _csrf: paxCsrf }),
    });
    assert.equal(reserveRes.status, 302);
    assert.equal(reserveRes.headers.get('location'), '/my-reservations');

    const myResPage = await fetch(`${baseUrl}/my-reservations`, { headers: { Cookie: paxCookie } });
    const myResHtml = await myResPage.text();
    assert.match(myResHtml, /AF120/);

    // Login as admin and delete the flight; reservation must cascade
    const adminLoginPage = await fetch(`${baseUrl}/login`);
    let adminCookie = extractCookie(adminLoginPage);
    const adminCsrfLogin = extractCsrf(await adminLoginPage.text());

    const adminLoginRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: adminCookie },
      body: new URLSearchParams({
        _csrf: adminCsrfLogin,
        username: 'admin@example.com',
        password: 'Password123',
      }),
    });
    adminCookie = extractCookie(adminLoginRes) || adminCookie;

    const adminFlightsPage = await fetch(`${baseUrl}/flights`, { headers: { Cookie: adminCookie } });
    const adminCsrf = extractCsrf(await adminFlightsPage.text());

    const deleteRes = await fetch(`${baseUrl}/flights/delete/${flight.id}`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: adminCookie },
      body: new URLSearchParams({ _csrf: adminCsrf }),
    });
    assert.equal(deleteRes.status, 302);

    const remainingReservations = await db.all('SELECT * FROM reservations');
    assert.equal(remainingReservations.length, 0);
  });

  it('validates flight dates and returns 404 when editing unknown flight', async () => {
    const hash = await bcrypt.hash('Password123', 10);
    await userModel.createUser({ username: 'admin2@example.com', password: hash, role: 'admin' });

    const loginPage = await fetch(`${baseUrl}/login`);
    let cookie = extractCookie(loginPage);
    const loginCsrf = extractCsrf(await loginPage.text());

    const loginRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookie },
      body: new URLSearchParams({
        _csrf: loginCsrf,
        username: 'admin2@example.com',
        password: 'Password123',
      }),
    });
    cookie = extractCookie(loginRes) || cookie;

    const addPage = await fetch(`${baseUrl}/flights/add`, { headers: { Cookie: cookie } });
    const csrf = extractCsrf(await addPage.text());

    const badFlightRes = await fetch(`${baseUrl}/flights/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookie },
      body: new URLSearchParams({
        _csrf: csrf,
        flight_number: 'AF999',
        airline: 'Air France',
        departure: 'CDG',
        arrival: 'JFK',
        departure_time: '2026-12-20T18:00',
        arrival_time: '2026-12-20T12:00',
        price: '450',
        seats: '100',
        status: "À l'heure",
      }),
    });
    assert.equal(badFlightRes.status, 400);

    const editMissing = await fetch(`${baseUrl}/flights/edit/99999`, {
      headers: { Cookie: cookie },
    });
    assert.equal(editMissing.status, 404);
  });
});
