const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../database/init');
const { authMiddleware, adminAuth } = require('../middleware/auth');
const { userValidation, storeValidation, handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

// Apply authentication and admin authorization to all routes
router.use(authMiddleware, adminAuth);

// Admin dashboard - get statistics
router.get('/dashboard', (req, res) => {
  const queries = [
    'SELECT COUNT(*) as count FROM Users',
    'SELECT COUNT(*) as count FROM Stores',
    'SELECT COUNT(*) as count FROM Ratings'
  ];
  
  Promise.all(queries.map(query => 
    new Promise((resolve, reject) => {
      db.get(query, (err, result) => {
        if (err) reject(err);
        else resolve(result.count);
      });
    })
  )).then(([usersCount, storesCount, ratingsCount]) => {
    res.json({
      usersCount,
      storesCount,
      ratingsCount
    });
  }).catch(err => {
    res.status(500).json({ message: 'Error fetching dashboard data' });
  });
});

// Add new user
router.post('/users', userValidation, handleValidationErrors, async (req, res) => {
  try {
    const { name, email, password, address, role } = req.body;
    
    // Check if user already exists
    db.get('SELECT id FROM Users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }
      
      if (user) {
        return res.status(400).json({ message: 'User already exists' });
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Insert new user
      db.run(
        'INSERT INTO Users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
        [name, email, hashedPassword, address || '', role || 'user'],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Error creating user' });
          }
          
          res.status(201).json({
            message: 'User created successfully',
            user: { id: this.lastID, name, email, role: role || 'user' }
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all users with filters
router.get('/users', (req, res) => {
  const { name, email, role, sort = 'name:asc' } = req.query;
  
  let query = 'SELECT id, name, email, address, role, created_at FROM Users WHERE 1=1';
  const params = [];
  
  if (name) {
    query += ' AND name LIKE ?';
    params.push(`%${name}%`);
  }
  
  if (email) {
    query += ' AND email LIKE ?';
    params.push(`%${email}%`);
  }
  
  if (role) {
    query += ' AND role = ?';
    params.push(role);
  }
  
  // Add sorting
  const [sortField, sortOrder] = sort.split(':');
  const validSortFields = ['name', 'email', 'role', 'created_at'];
  if (validSortFields.includes(sortField)) {
    query += ` ORDER BY ${sortField} ${sortOrder.toUpperCase()}`;
  }
  
  db.all(query, params, (err, users) => {
    if (err) {
      return res.status(500).json({ message: 'Error fetching users' });
    }
    
    res.json(users);
  });
});

// Get user details by ID
router.get('/users/:id', (req, res) => {
  const userId = req.params.id;
  
  db.get(
    `SELECT u.id, u.name, u.email, u.address, u.role, u.created_at,
            s.name as store_name, s.email as store_email, s.address as store_address
     FROM Users u
     LEFT JOIN Stores s ON u.id = s.owner_id
     WHERE u.id = ?`,
    [userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ message: 'Error fetching user' });
      }
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      // Get user's store rating if they are a store owner
      if (user.role === 'owner' && user.store_name) {
        db.get(
          'SELECT AVG(rating) as average_rating, COUNT(*) as total_ratings FROM Ratings WHERE store_id = (SELECT id FROM Stores WHERE owner_id = ?)',
          [userId],
          (err, ratingData) => {
            if (err) {
              return res.status(500).json({ message: 'Error fetching rating data' });
            }
            
            res.json({
              ...user,
              average_rating: ratingData.average_rating || 0,
              total_ratings: ratingData.total_ratings || 0
            });
          }
        );
      } else {
        res.json(user);
      }
    }
  );
});

// Add new store
router.post('/stores', storeValidation, handleValidationErrors, (req, res) => {
  const { name, email, address, owner_id } = req.body;
  
  // Check if store already exists
  db.get('SELECT id FROM Stores WHERE email = ?', [email], (err, store) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    
    if (store) {
      return res.status(400).json({ message: 'Store already exists' });
    }
    
    // Verify owner exists and has owner role
    if (owner_id) {
      db.get('SELECT role FROM Users WHERE id = ?', [owner_id], (err, user) => {
        if (err) {
          return res.status(500).json({ message: 'Database error' });
        }
        
        if (!user || user.role !== 'owner') {
          return res.status(400).json({ message: 'Invalid owner ID or user is not a store owner' });
        }
        
        // Insert store
        db.run(
          'INSERT INTO Stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)',
          [name, email, address || '', owner_id],
          function(err) {
            if (err) {
              return res.status(500).json({ message: 'Error creating store' });
            }
            
            res.status(201).json({
              message: 'Store created successfully',
              store: { id: this.lastID, name, email, address: address || '' }
            });
          }
        );
      });
    } else {
      // Insert store without owner
      db.run(
        'INSERT INTO Stores (name, email, address) VALUES (?, ?, ?)',
        [name, email, address || ''],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Error creating store' });
          }
          
          res.status(201).json({
            message: 'Store created successfully',
            store: { id: this.lastID, name, email, address: address || '' }
          });
        }
      );
    }
  });
});

// Get all stores with filters
router.get('/stores', (req, res) => {
  const { name, email, sort = 'name:asc' } = req.query;
  
  let query = `
    SELECT s.id, s.name, s.email, s.address, s.created_at,
           AVG(r.rating) as average_rating,
           COUNT(r.id) as total_ratings
    FROM Stores s
    LEFT JOIN Ratings r ON s.id = r.store_id
    WHERE 1=1
  `;
  const params = [];
  
  if (name) {
    query += ' AND s.name LIKE ?';
    params.push(`%${name}%`);
  }
  
  if (email) {
    query += ' AND s.email LIKE ?';
    params.push(`%${email}%`);
  }
  
  query += ' GROUP BY s.id';
  
  // Add sorting
  const [sortField, sortOrder] = sort.split(':');
  const validSortFields = ['name', 'email', 'average_rating', 'created_at'];
  if (validSortFields.includes(sortField)) {
    query += ` ORDER BY ${sortField} ${sortOrder.toUpperCase()}`;
  }
  
  db.all(query, params, (err, stores) => {
    if (err) {
      return res.status(500).json({ message: 'Error fetching stores' });
    }
    
    res.json(stores);
  });
});

module.exports = router;
