const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

router.get('/ca', protect, authorize('hod'), async (req, res) => {
  try {
    const cas = await User.find({ 
      userType: 'ca',
      dept: req.user.dept
    }).select('-password');
    
    res.status(200).json({ success: true, data: cas });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/hod', protect, async (req, res) => {
  try {
    if (req.user.userType !== 'admin' && req.user.userType !== 'superadmin') {
      return res.status(403).json({ success: false, message: 'Not authorized to access this route' });
    }
    
    const hods = await User.find({ userType: 'hod' }).select('-password');
    
    res.status(200).json({ success: true, data: hods });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/dept/:dept', protect, authorize('ca', 'hod'), async (req, res) => {
  try {
    if (req.user.dept !== req.params.dept) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this department' });
    }
    
    const users = await User.find({ dept: req.params.dept }).select('-password');
    
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;