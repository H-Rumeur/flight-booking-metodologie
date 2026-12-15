/**
 * Data access methods for users.
 * @param {ReturnType<import('../db/database').createDatabase>} db
 */
function createUserModel(db) {
  return {
    async findByUsername(username) {
      await db.ready;
      return db.get('SELECT * FROM users WHERE LOWER(username) = LOWER(?)', [username]);
    },

    async findById(id) {
      await db.ready;
      return db.get('SELECT id, username, role, created_at FROM users WHERE id = ?', [id]);
    },

    async createUser({ username, password = null, role = 'client' }) {
      await db.ready;
      const result = await db.run(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        [username.trim().toLowerCase(), password, role]
      );
      return this.findById(result.lastID);
    },

    async countAll() {
      await db.ready;
      const row = await db.get('SELECT COUNT(*) AS count FROM users');
      return row.count;
    },

    async listAll() {
      await db.ready;
      return db.all('SELECT id, username, role, created_at FROM users ORDER BY id DESC');
    },
  };
}

module.exports = { createUserModel };
