const express = require('express');
const { db } = require('../database/init');
const { authMiddleware, ownerAuth } = require('../middleware/auth');

const router = express.Router();

// Apply authentication and owner authorization to all routes
router.use(authMiddleware, ownerAuth);

// Get owner dashboard data
router.get('/dashboard', (req, res) => {
  const ownerId = req.user.id;
  
  // Get owner's store
  db.get('SELECT id, name FROM Stores WHERE owner_id = ?', [ownerId], (err, store) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    
    if (!store) {
      return res.status(404).json({ message: 'No store found for this owner' });
    }
    
    // Get store statistics
    const query = `
      SELECT 
        AVG(rating) as average_rating,
        COUNT(*) as total_ratings,
        COUNT(DISTINCT user_id) as unique_raters
      FROM Ratings 
      WHERE store_id = ?
    `;
    
    db.get(query, [store.id], (err, stats) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }
      
      // Get list of users who rated the store
      const ratersQuery = `
        SELECT u.id, u.name, u.email, r.rating, r.created_at
        FROM Ratings r
        JOIN Users u ON r.user_id = u.id
        WHERE r.store_id = ?
        ORDER BY r.created_at DESC
      `;
      
      db.all(ratersQuery, [store.id], (err, raters) => {
        if (err) {
          return res.status(500).json({ message: 'Database error' });
        }
        
        res.json({
          store: {
            id: store.id,
            name: store.name
          },
          statistics: {
            average_rating: stats.average_rating || 0,
            total_ratings: stats.total_ratings || 0,
            unique_raters: stats.unique_raters || 0
          },
          raters: raters
        });
      });
    });
  });
});

// Get detailed rating analytics
router.get('/analytics', (req, res) => {
  const ownerId = req.user.id;
  
  // Get owner's store
  db.get('SELECT id FROM Stores WHERE owner_id = ?', [ownerId], (err, store) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    
    if (!store) {
      return res.status(404).json({ message: 'No store found for this owner' });
    }
    
    // Get rating distribution
    const distributionQuery = `
      SELECT rating, COUNT(*) as count
      FROM Ratings 
      WHERE store_id = ?
      GROUP BY rating
      ORDER BY rating
    `;
    
    // Get recent ratings
    const recentRatingsQuery = `
      SELECT u.name as user_name, r.rating, r.created_at, r.updated_at
      FROM Ratings r
      JOIN Users u ON r.user_id = u.id
      WHERE r.store_id = ?
      ORDER BY r.updated_at DESC
      LIMIT 10
    `;
    
    Promise.all([
      new Promise((resolve, reject) => {
        db.all(distributionQuery, [store.id], (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      }),
      new Promise((resolve, reject) => {
        db.all(recentRatingsQuery, [store.id], (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      })
    ]).then(([distribution, recentRatings]) => {
      res.json({
        rating_distribution: distribution,
        recent_ratings: recentRatings
      });
    }).catch(err => {
      res.status(500).json({ message: 'Error fetching analytics data' });
    });
  });
});

module.exports = router;
