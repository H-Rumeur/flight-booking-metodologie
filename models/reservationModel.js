/**
 * Data access methods for reservations.
 * @param {ReturnType<import('../db/database').createDatabase>} db
 */
function createReservationModel(db) {
  return {
    async findByUserId(userId) {
      await db.ready;
      return db.all(
        `SELECT
          r.id,
          r.created_at AS booked_at,
          f.id AS flight_id,
          f.flights_number,
          f.airline,
          f.departure,
          f.arrival,
          f.departure_time,
          f.arrival_time,
          f.price,
          f.status
        FROM reservations r
        JOIN flights f ON r.flight_id = f.id
        WHERE r.user_id = ?
        ORDER BY f.departure_time ASC`,
        [userId]
      );
    },

    async findByUserAndFlight(userId, flightId) {
      await db.ready;
      return db.get(
        'SELECT * FROM reservations WHERE user_id = ? AND flight_id = ?',
        [userId, flightId]
      );
    },

    async create(userId, flightId) {
      await db.ready;
      const result = await db.run(
        'INSERT INTO reservations (user_id, flight_id) VALUES (?, ?)',
        [userId, flightId]
      );
      return result.lastID;
    },

    async deleteByIdAndUser(reservationId, userId) {
      await db.ready;
      const result = await db.run(
        'DELETE FROM reservations WHERE id = ? AND user_id = ?',
        [reservationId, userId]
      );
      return result.changes > 0;
    },

    async countByUser(userId) {
      await db.ready;
      const row = await db.get(
        'SELECT COUNT(*) AS count FROM reservations WHERE user_id = ?',
        [userId]
      );
      return row.count;
    },

    async countAll() {
      await db.ready;
      const row = await db.get('SELECT COUNT(*) AS count FROM reservations');
      return row.count;
    },

    async findRecentAll(limit = 20) {
      await db.ready;
      return db.all(
        `SELECT
          r.id,
          r.created_at AS booked_at,
          u.username,
          f.flights_number,
          f.airline,
          f.departure,
          f.arrival,
          f.departure_time,
          f.price
        FROM reservations r
        JOIN users u ON r.user_id = u.id
        JOIN flights f ON r.flight_id = f.id
        ORDER BY r.id DESC
        LIMIT ?`,
        [limit]
      );
    },
  };
}

module.exports = { createReservationModel };
