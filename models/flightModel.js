/**
 * Data access methods for flights.
 * @param {ReturnType<import('../db/database').createDatabase>} db
 */
function createFlightModel(db) {
  return {
    async findAll(userId = null) {
      await db.ready;
      return db.all(
        `SELECT
          f.*,
          COUNT(r.id) AS reserved_count,
          CASE WHEN SUM(CASE WHEN r.user_id = ? THEN 1 ELSE 0 END) > 0 THEN 1 ELSE 0 END AS is_reserved_by_user
        FROM flights f
        LEFT JOIN reservations r ON r.flight_id = f.id
        GROUP BY f.id
        ORDER BY f.departure_time ASC`,
        [userId]
      );
    },

    async findById(id) {
      await db.ready;
      return db.get(
        `SELECT f.*, COUNT(r.id) AS reserved_count
         FROM flights f
         LEFT JOIN reservations r ON r.flight_id = f.id
         WHERE f.id = ?
         GROUP BY f.id`,
        [id]
      );
    },

    async create({
      flight_number,
      airline = 'SkyGate Air',
      departure,
      arrival,
      departure_time,
      arrival_time,
      price = 199,
      seats = 120,
      status = "À l'heure",
    }) {
      await db.ready;
      const result = await db.run(
        `INSERT INTO flights
          (flights_number, airline, departure, arrival, departure_time, arrival_time, price, seats, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          flight_number.trim().toUpperCase(),
          airline.trim(),
          departure.trim().toUpperCase(),
          arrival.trim().toUpperCase(),
          departure_time,
          arrival_time,
          Number(price),
          Number(seats),
          status,
        ]
      );
      return this.findById(result.lastID);
    },

    async update(
      id,
      { flight_number, airline, departure, arrival, departure_time, arrival_time, price, seats, status }
    ) {
      await db.ready;
      const result = await db.run(
        `UPDATE flights
         SET flights_number = ?, airline = ?, departure = ?, arrival = ?,
             departure_time = ?, arrival_time = ?, price = ?, seats = ?, status = ?
         WHERE id = ?`,
        [
          flight_number.trim().toUpperCase(),
          airline.trim(),
          departure.trim().toUpperCase(),
          arrival.trim().toUpperCase(),
          departure_time,
          arrival_time,
          Number(price),
          Number(seats),
          status,
          id,
        ]
      );
      return result.changes > 0;
    },

    async delete(id) {
      await db.ready;
      const result = await db.run('DELETE FROM flights WHERE id = ?', [id]);
      return result.changes > 0;
    },

    async countAll() {
      await db.ready;
      const row = await db.get('SELECT COUNT(*) AS count FROM flights');
      return row.count;
    },
  };
}

module.exports = { createFlightModel };
