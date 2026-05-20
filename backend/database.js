const { Database } = require('@sqlitecloud/drivers');

const db = new Database("sqlitecloud://ce3yvllesk.sqlite.cloud:8860/ajanthagas?apikey=kOt8yvfwRbBFka2FXT1Q1ybJKaDEtzTya3SWEGzFbvE");

const initializeDatabase = async () => {
  try {
    await db.sql`
      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL
      );
    `;
    console.log('Database initialized');
  } catch (err) {
    console.error('Error initializing database:', err.message);
  }
};

module.exports = { db, initializeDatabase };
