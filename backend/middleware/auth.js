const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  console.log('Auth middleware triggered for route:', req.originalUrl);
  console.log('Headers:', req.headers);
  
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
    console.log('Token extracted from Authorization header');
  }

  if (!token) {
    console.log('No token found in request');
    return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
  }
  
  console.log('Token found, verifying...');

  try {
    console.log('JWT Secret length:', process.env.JWT_SECRET ? process.env.JWT_SECRET.length : 0);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Token verified successfully, decoded payload:', decoded);

    console.log('Finding user with ID:', decoded.id);
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      console.log('User not found with ID:', decoded.id);
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    
    console.log('User found:', { 
      id: req.user._id, 
      name: req.user.name, 
      userType: req.user.userType 
    });

    next();
  } catch (error) {
    console.error('Token verification error:', error);
    console.error('Error message:', error.message);
    console.error('Error name:', error.name);
    return res.status(401).json({ 
      success: false, 
      message: 'Not authorized to access this route',
      error: error.message
    });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.userType)) {
      return res.status(403).json({ 
        success: false, 
        message: `User role ${req.user.userType} is not authorized to access this route` 
      });
    }
    next();
  };
};