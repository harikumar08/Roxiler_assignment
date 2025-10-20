const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../database/init');
const { userValidation, userSignupValidation, passwordUpdateValidation, handleValidationErrors } = require('../middleware/validation');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// User signup (only for normal users)
router.post('/signup', userSignupValidation, handleValidationErrors, async (req, res) => {
  try {
    const { name, email, password, address } = req.body;
    console.log('Signup attempt:', { name, email, address: address ? 'provided' : 'not provided' });
    
    // Check if user already exists
    db.get('SELECT id FROM Users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        console.error('Database error during user check:', err);
        return res.status(500).json({ message: 'Database error: ' + err.message });
      }
      
      if (user) {
        return res.status(400).json({ message: 'User already exists' });
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Insert new user with 'user' role
      db.run(
        'INSERT INTO Users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
        [name, email, hashedPassword, address || '', 'user'],
        function(err) {
          if (err) {
            console.error('Database error during user creation:', err);
            return res.status(500).json({ message: 'Error creating user: ' + err.message });
          }
          
          // Generate JWT token
          const token = jwt.sign(
            { id: this.lastID, email, role: 'user' },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
          );
          
          res.status(201).json({
            message: 'User created successfully',
            token,
            user: { id: this.lastID, name, email, role: 'user' }
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    
    db.get('SELECT * FROM Users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }
      
      if (!user) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }
      
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }
      
      // Generate JWT token
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      
      res.json({
        message: 'Login successful',
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update password
router.patch('/update-password', authMiddleware, passwordUpdateValidation, handleValidationErrors, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const userId = req.user.id;
    
    // Get current user
    db.get('SELECT password FROM Users WHERE id = ?', [userId], async (err, user) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      // Verify old password
      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }
      
      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      
      // Update password
      db.run('UPDATE Users SET password = ? WHERE id = ?', [hashedPassword, userId], (err) => {
        if (err) {
          return res.status(500).json({ message: 'Error updating password' });
        }
        
        res.json({ message: 'Password updated successfully' });
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Logout (client-side token removal)
router.post('/logout', authMiddleware, (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;
