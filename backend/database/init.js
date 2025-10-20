const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create database connection
const dbPath = path.join(__dirname, 'store_ratings.db');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
const initDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Drop and recreate Users table to update constraints
      db.run(`DROP TABLE IF EXISTS Users`);
      
      // Create Users table
      db.run(`
        CREATE TABLE Users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL CHECK(length(name) >= 2 AND length(name) <= 100),
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          address TEXT CHECK(length(address) <= 400),
          role TEXT NOT NULL CHECK(role IN ('admin', 'user', 'owner')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create Stores table
      db.run(`
        CREATE TABLE IF NOT EXISTS Stores (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL CHECK(length(name) >= 2 AND length(name) <= 100),
          email TEXT UNIQUE NOT NULL,
          address TEXT CHECK(length(address) <= 400),
          owner_id INTEGER REFERENCES Users(id) ON DELETE CASCADE,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create Ratings table
      db.run(`
        CREATE TABLE IF NOT EXISTS Ratings (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
          store_id INTEGER NOT NULL REFERENCES Stores(id) ON DELETE CASCADE,
          rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user_id, store_id)
        )
      `);

      // Create indexes for better performance
      db.run(`CREATE INDEX IF NOT EXISTS idx_users_email ON Users(email)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_stores_name ON Stores(name)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_ratings_store_id ON Ratings(store_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_ratings_user_id ON Ratings(user_id)`);

      // Insert default admin user
      const bcrypt = require('bcryptjs');
      const hashedPassword = bcrypt.hashSync('Admin@123', 10);
      
      db.run(`
        INSERT OR IGNORE INTO Users (name, email, password, role) 
        VALUES (?, ?, ?, ?)
      `, ['System Administrator', 'admin@store-ratings.com', hashedPassword, 'admin'], (err) => {
        if (err) {
          console.error('Error creating admin user:', err);
          reject(err);
        } else {
          console.log('Database initialized successfully');
          resolve();
        }
      });
    });
  });
};

module.exports = { db, initDatabase };
