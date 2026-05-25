const express = require('express');
const router = express.Router();
const User = require('../models/User');
const LeaveBalance = require('../models/LeaveBalance');
const jwt = require('jsonwebtoken');
const { protect } = require('../middleware/auth');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    console.log('Registration request received:', req.body);
    const { name, password, userType, dept, year } = req.body;
    
    // Log the extracted data
    console.log('Extracted data:', { name, password: '***', userType, dept, year });

    // Check if user already exists
    const userExists = await User.findOne({ name, userType });
    if (userExists) {
      console.log('User already exists:', { name, userType });
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    // Create user with detailed logging
    console.log('Creating user with data:', { 
      name, 
      password: '***', 
      userType, 
      dept, 
      year: userType === 'student' ? year : undefined 
    });
    
    const user = await User.create({
      name,
      password,
      userType,
      dept,
      year: userType === 'student' ? year : undefined
    });
    
    console.log('User created successfully:', { 
      id: user._id, 
      name: user.name, 
      userType: user.userType, 
      dept: user.dept, 
      year: user.year 
    });

    // Create leave balance for student
    if (userType === 'student') {
      await LeaveBalance.create({
        userId: user._id
      });
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        userType: user.userType,
        dept: user.dept,
        year: user.year
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
  try {
    console.log('Login request received:', req.body);
    const { name, password, userType } = req.body;
    
    // Log the extracted data
    console.log('Attempting login with:', { name, password: '***', userType });

    // Check if user exists
    const user = await User.findOne({ name, userType });
    if (!user) {
      console.log('User not found:', { name, userType });
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    
    console.log('User found:', { 
      id: user._id, 
      name: user.name, 
      userType: user.userType, 
      dept: user.dept, 
      year: user.year 
    });

    // Check if password matches
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(user._id);

    // Get leave balance for students
    let leaveBalance = null;
    if (userType === 'student') {
      leaveBalance = await LeaveBalance.findOne({ userId: user._id });
      
      // Create balance if it doesn't exist
      if (!leaveBalance) {
        leaveBalance = await LeaveBalance.create({
          userId: user._id
        });
      }
    }

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        userType: user.userType,
        dept: user.dept,
        year: user.year
      },
      leaveBalance: userType === 'student' ? {
        leaveRemaining: leaveBalance.leaveRemaining,
        odRemaining: leaveBalance.odRemaining
      } : null
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    // Get leave balance for students
    let leaveBalance = null;
    if (user.userType === 'student') {
      leaveBalance = await LeaveBalance.findOne({ userId: user._id });
    }

    res.status(200).json({
      success: true,
      user,
      leaveBalance: user.userType === 'student' ? {
        leaveRemaining: leaveBalance?.leaveRemaining || 10,
        odRemaining: leaveBalance?.odRemaining || 5
      } : null
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;