const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DEFAULT_DB_PATH = path.join(__dirname, 'aeroport.db');

/**
 * Wraps a sqlite3 Database instance with Promise helpers and schema initialization/migrations.
 * @param {string} [dbPath]
 */
function createDatabase(dbPath = DEFAULT_DB_PATH) {
  let rawDb;

  const ready = new Promise((resolve, reject) => {
    rawDb = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        return reject(err);
      }
      initSchema()
        .then(resolve)
        .catch(reject);
    });
  });

  function run(sql, params = []) {
    return new Promise((resolve, reject) => {
      rawDb.run(sql, params, function onRun(err) {
        if (err) return reject(err);
        resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  }

  function get(sql, params = []) {
    return new Promise((resolve, reject) => {
      rawDb.get(sql, params, (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });
  }

  function all(sql, params = []) {
    return new Promise((resolve, reject) => {
      rawDb.all(sql, params, (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });
  }

  function exec(sql) {
    return new Promise((resolve, reject) => {
      rawDb.exec(sql, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }

  function close() {
    return new Promise((resolve, reject) => {
      rawDb.close((err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }

  async function hasColumn(tableName, columnName) {
    const columns = await all(`PRAGMA table_info(${tableName})`);
    return columns.some((col) => col.name === columnName);
  }

  async function initSchema() {
    await run('PRAGMA foreign_keys = ON');

    await run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT,
        role TEXT NOT NULL DEFAULT 'client',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    if (!(await hasColumn('users', 'created_at'))) {
      await run('ALTER TABLE users ADD COLUMN created_at TEXT');
    }

    await run(`
      CREATE TABLE IF NOT EXISTS flights (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        flights_number TEXT NOT NULL,
        airline TEXT NOT NULL DEFAULT 'SkyGate Air',
        departure TEXT NOT NULL,
        arrival TEXT NOT NULL,
        departure_time TEXT NOT NULL,
        arrival_time TEXT NOT NULL,
        price REAL NOT NULL DEFAULT 199,
        seats INTEGER NOT NULL DEFAULT 120,
        status TEXT NOT NULL DEFAULT 'À l''heure',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const flightColumnMigrations = [
      ['airline', "TEXT NOT NULL DEFAULT 'SkyGate Air'"],
      ['price', 'REAL NOT NULL DEFAULT 199'],
      ['seats', 'INTEGER NOT NULL DEFAULT 120'],
      ['status', "TEXT NOT NULL DEFAULT 'À l''heure'"],
      ['created_at', 'TEXT'],
    ];

    for (const [col, definition] of flightColumnMigrations) {
      if (!(await hasColumn('flights', col))) {
        await run(`ALTER TABLE flights ADD COLUMN ${col} ${definition}`);
      }
    }

    const existingResTable = await get(
      "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'reservations'"
    );

    if (!existingResTable) {
      await run(`
        CREATE TABLE reservations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          flight_id INTEGER NOT NULL,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user_id, flight_id),
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY(flight_id) REFERENCES flights(id) ON DELETE CASCADE
        )
      `);
    } else if (!existingResTable.sql.includes('ON DELETE CASCADE')) {
      // Safely rebuild reservations table to enforce ON DELETE CASCADE and unique bookings
      await run('PRAGMA foreign_keys = OFF');
      await exec(`
        BEGIN TRANSACTION;
        CREATE TABLE reservations_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          flight_id INTEGER NOT NULL,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user_id, flight_id),
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY(flight_id) REFERENCES flights(id) ON DELETE CASCADE
        );
        INSERT OR IGNORE INTO reservations_new (id, user_id, flight_id, created_at)
        SELECT id, user_id, flight_id, created_at FROM reservations;
        DROP TABLE reservations;
        ALTER TABLE reservations_new RENAME TO reservations;
        COMMIT;
      `);
      await run('PRAGMA foreign_keys = ON');
    }
  }

  return {
    ready,
    run,
    get,
    all,
    exec,
    close,
  };
}

const defaultDb = createDatabase();

module.exports = {
  createDatabase,
  defaultDb,
};
