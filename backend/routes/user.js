const express = require('express');
const { db } = require('../database/init');
const { authMiddleware, userAuth } = require('../middleware/auth');
const { ratingValidation, handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

// Apply authentication and user authorization to all routes
router.use(authMiddleware, userAuth);

// Get all stores with user's ratings
router.get('/stores', (req, res) => {
  const { name, address, sort = 'name:asc' } = req.query;
  const userId = req.user.id;
  
  let query = `
    SELECT s.id, s.name, s.email, s.address, s.created_at,
           AVG(r_all.rating) as overall_rating,
           COUNT(r_all.id) as total_ratings,
           r_user.rating as user_rating
    FROM Stores s
    LEFT JOIN Ratings r_all ON s.id = r_all.store_id
    LEFT JOIN Ratings r_user ON s.id = r_user.store_id AND r_user.user_id = ?
    WHERE 1=1
  `;
  const params = [userId];
  
  if (name) {
    query += ' AND s.name LIKE ?';
    params.push(`%${name}%`);
  }
  
  if (address) {
    query += ' AND s.address LIKE ?';
    params.push(`%${address}%`);
  }
  
  query += ' GROUP BY s.id, r_user.rating';
  
  // Add sorting
  const [sortField, sortOrder] = sort.split(':');
  const validSortFields = ['name', 'address', 'overall_rating', 'created_at'];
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

// Submit rating for a store
router.post('/ratings', ratingValidation, handleValidationErrors, (req, res) => {
  const { store_id, rating } = req.body;
  const userId = req.user.id;
  
  // Check if store exists
  db.get('SELECT id FROM Stores WHERE id = ?', [store_id], (err, store) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }
    
    // Check if user already rated this store
    db.get('SELECT id FROM Ratings WHERE user_id = ? AND store_id = ?', [userId, store_id], (err, existingRating) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }
      
      if (existingRating) {
        // Update existing rating
        db.run(
          'UPDATE Ratings SET rating = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND store_id = ?',
          [rating, userId, store_id],
          function(err) {
            if (err) {
              return res.status(500).json({ message: 'Error updating rating' });
            }
            
            res.json({ message: 'Rating updated successfully' });
          }
        );
      } else {
        // Insert new rating
        db.run(
          'INSERT INTO Ratings (user_id, store_id, rating) VALUES (?, ?, ?)',
          [userId, store_id, rating],
          function(err) {
            if (err) {
              return res.status(500).json({ message: 'Error submitting rating' });
            }
            
            res.status(201).json({ message: 'Rating submitted successfully' });
          }
        );
      }
    });
  });
});

// Update existing rating
router.patch('/ratings/:storeId', ratingValidation, handleValidationErrors, (req, res) => {
  const { storeId } = req.params;
  const { rating } = req.body;
  const userId = req.user.id;
  
  // Check if rating exists
  db.get('SELECT id FROM Ratings WHERE user_id = ? AND store_id = ?', [userId, storeId], (err, existingRating) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    
    if (!existingRating) {
      return res.status(404).json({ message: 'Rating not found' });
    }
    
    // Update rating
    db.run(
      'UPDATE Ratings SET rating = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND store_id = ?',
      [rating, userId, storeId],
      function(err) {
        if (err) {
          return res.status(500).json({ message: 'Error updating rating' });
        }
        
        res.json({ message: 'Rating updated successfully' });
      }
    );
  });
});

// Get user's ratings
router.get('/ratings', (req, res) => {
  const userId = req.user.id;
  
  const query = `
    SELECT r.id, r.rating, r.created_at, r.updated_at,
           s.id as store_id, s.name as store_name, s.address as store_address
    FROM Ratings r
    JOIN Stores s ON r.store_id = s.id
    WHERE r.user_id = ?
    ORDER BY r.updated_at DESC
  `;
  
  db.all(query, [userId], (err, ratings) => {
    if (err) {
      return res.status(500).json({ message: 'Error fetching ratings' });
    }
    
    res.json(ratings);
  });
});

module.exports = router;
