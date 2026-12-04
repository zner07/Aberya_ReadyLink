'use strict';
/* Database access. This is the ONLY file that talks to a SQLite driver.
   Everything else (services, routes, tests) uses the small interface returned by openDatabase():

     db.exec(sql)                 run one or more statements
     db.run(sql, [params])        INSERT / UPDATE / DELETE  -> { changes, lastInsertRowid }
     db.get(sql, [params])        one row (plain object) or undefined
     db.all(sql, [params])        array of rows
     db.transaction(fn)           runs fn() inside BEGIN IMMEDIATE ... COMMIT (ROLLBACK if fn throws)
     db.close()
     db.driver                    'better-sqlite3' or 'node-sqlite'

   Drivers
     better-sqlite3  the recommended driver (an optional npm package with a native part).
     node-sqlite     the SQLite built into Node.js 22.5 and newer ("node:sqlite"). No install needed.
   DB_DRIVER=auto (default) tries better-sqlite3 first and falls back to node-sqlite with a clear message,
   so a failed native install on Windows does not stop the project. Both are real SQLite and use the same SQL.

   To move to PostgreSQL later, this file and the SQL in src/services are the only places that change. */
const fs = require('node:fs');
const path = require('node:path');

const SCHEMA_VERSION = 3;
const SCHEMA_FILE = path.join(__dirname, 'schema.sql');

function loadBetterSqlite3() {
  try {
    return require('better-sqlite3');
  } catch (err) {
    const e = new Error(`better-sqlite3 is not available (${err.code || err.message}). Run "npm install" in the server folder, or use DB_DRIVER=node-sqlite.`);
    e.code = 'DRIVER_UNAVAILABLE';
    throw e;
  }
}

function loadNodeSqlite() {
  try {
    return require('node:sqlite');
  } catch (err) {
    const e = new Error('node:sqlite is not available. It needs Node.js 22.5 or newer.');
    e.code = 'DRIVER_UNAVAILABLE';
    throw e;
  }
}

/* Which drivers work on this computer? Used by the tests. */
function availableDrivers() {
  const found = [];
  for (const [name, load] of [['better-sqlite3', loadBetterSqlite3], ['node-sqlite', loadNodeSqlite]]) {
    try {
      load();
      found.push(name);
    } catch (err) {
      /* not available */
    }
  }
  return found;
}

function adapt(raw, driver, isMemory) {
  const cache = new Map();
  const stmt = (sql) => {
    let s = cache.get(sql);
    if (!s) {
      s = raw.prepare(sql);
      cache.set(sql, s);
    }
    return s;
  };
  const plain = (row) => (row ? { ...row } : undefined);

  raw.exec('PRAGMA foreign_keys = ON');
  raw.exec('PRAGMA busy_timeout = 3000');
  if (!isMemory) raw.exec('PRAGMA journal_mode = WAL');

  return {
    driver,
    exec: (sql) => raw.exec(sql),
    run(sql, params = []) {
      const r = stmt(sql).run(...params);
      return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) };
    },
    get: (sql, params = []) => plain(stmt(sql).get(...params)),
    all: (sql, params = []) => stmt(sql).all(...params).map(plain),
    transaction(fn) {
      raw.exec('BEGIN IMMEDIATE');
      try {
        const result = fn();
        raw.exec('COMMIT');
        return result;
      } catch (err) {
        try {
          raw.exec('ROLLBACK');
        } catch (rollbackErr) {
          /* the original error is the useful one */
        }
        throw err;
      }
    },
    close() {
      cache.clear();
      raw.close();
    },
  };
}

function open(driver, file) {
  const isMemory = file === ':memory:';
  if (!isMemory) fs.mkdirSync(path.dirname(file), { recursive: true });
  if (driver === 'better-sqlite3') {
    const Database = loadBetterSqlite3();
    return adaptOrClose(new Database(file), 'better-sqlite3', isMemory);
  }
  const { DatabaseSync } = loadNodeSqlite();
  return adaptOrClose(new DatabaseSync(file), 'node-sqlite', isMemory);
}

/* adapt() runs a few PRAGMA statements. If one of them fails, close the connection we just opened. */
function adaptOrClose(raw, driver, isMemory) {
  try {
    return adapt(raw, driver, isMemory);
  } catch (err) {
    closeQuietly(raw);
    throw err;
  }
}

/* An open connection keeps the database file (and its -wal and -shm files) locked.
   On Windows a locked file cannot be deleted or moved, so every error path must close what it opened. */
function closeQuietly(connection) {
  try {
    connection.close();
  } catch (err) {
    /* already closed, or nothing more we can do: the original error is the useful one */
  }
}

function migrateV1ToV2(db) {
  const previous = db.get("SELECT seq FROM sqlite_sequence WHERE name = 'reports'");
  db.exec('PRAGMA foreign_keys = OFF');

  try {
    db.transaction(() => {
      db.exec(`
        CREATE TABLE reports_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          public_id TEXT NOT NULL UNIQUE,
          type TEXT NOT NULL CHECK (type IN ('tree','drain','road','pole','flood','slope','river','wall','other')),
          lat REAL NOT NULL,
          lng REAL NOT NULL,
          ai_level TEXT NOT NULL CHECK (ai_level IN ('hi','mod','lo')),
          level TEXT NOT NULL CHECK (level IN ('hi','mod','lo')),
          status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Verified','Under monitoring','Resolved')),
          description TEXT NOT NULL,
          photo_file TEXT,
          client_id TEXT,
          is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1)),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        INSERT INTO reports_new
        SELECT id, public_id, type, lat, lng, ai_level, level, status,
               description, photo_file, client_id, is_sample, created_at, updated_at
        FROM reports;

        DROP TABLE reports;
        ALTER TABLE reports_new RENAME TO reports;
        CREATE INDEX idx_reports_client ON reports (client_id);
        PRAGMA user_version = 2;
      `);

      const current = db.get("SELECT seq FROM sqlite_sequence WHERE name = 'reports'");
      const preserved = Math.max(Number(previous?.seq || 0), Number(current?.seq || 0));

      if (current) {
        db.run("UPDATE sqlite_sequence SET seq = ? WHERE name = 'reports'", [preserved]);
      } else if (preserved > 0) {
        db.run("INSERT INTO sqlite_sequence (name, seq) VALUES ('reports', ?)", [preserved]);
      }

      const violations = db.all('PRAGMA foreign_key_check');
      if (violations.length) {
        throw new Error('Foreign-key violations: ' + JSON.stringify(violations));
      }
    });
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
}

function migrateV2ToV3(db) {
  db.transaction(() => {
    db.exec(`
      ALTER TABLE reports ADD COLUMN idempotency_key TEXT;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_client_idempotency
      ON reports (client_id, idempotency_key)
      WHERE idempotency_key IS NOT NULL;

      PRAGMA user_version = 3;
    `);
  });
}

/* Creates the tables when the database is new. Safe to run every time the server starts. */
function initSchema(db) {
  const version = db.get('PRAGMA user_version').user_version;

  if (version > SCHEMA_VERSION) {
    throw new Error(`This database was created by a newer version of READYLINK (schema ${version}, this server knows ${SCHEMA_VERSION}).`);
  }

  if (version === 0) {
    db.transaction(() => {
      db.exec(fs.readFileSync(SCHEMA_FILE, 'utf8'));
      db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    });
    return;
  }

  if (version === 1) {
    migrateV1ToV2(db);
    migrateV2ToV3(db);
    return;
  }

  if (version === 2) {
    migrateV2ToV3(db);
  }
}

/* options: { driver: 'auto' | 'better-sqlite3' | 'node-sqlite', onFallback(message) } */
function openDatabase(file, { driver = 'auto', onFallback } = {}) {
  if (!['auto', 'better-sqlite3', 'node-sqlite'].includes(driver)) throw new Error(`Unknown database driver "${driver}".`);
  let db;
  if (driver === 'auto') {
    try {
      db = open('better-sqlite3', file);
    } catch (err) {
      if (err.code !== 'DRIVER_UNAVAILABLE' && !/better_sqlite3|better-sqlite3|NODE_MODULE_VERSION|\.node/i.test(String(err.message))) throw err;
      if (onFallback) onFallback(`${err.message.split('\n')[0]} Using the SQLite built into Node.js (node:sqlite) instead.`);
      db = open('node-sqlite', file);
    }
  } else {
    db = open(driver, file);
  }
  try {
    initSchema(db);
  } catch (err) {
    closeQuietly(db); // for example "database created by a newer version": do not leave the file open
    throw err;
  }
  return db;
}

module.exports = { openDatabase, availableDrivers, SCHEMA_VERSION };


