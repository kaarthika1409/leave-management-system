const express = require('express');
const router = express.Router();
const User = require('../models/User');
const LeaveBalance = require('../models/LeaveBalance');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/students
// @desc    Get all students
// @access  Private (CA and HOD only)
router.get('/', protect, authorize('ca', 'hod'), async (req, res) => {
  try {
    // Filter by department for CA and HOD
    const filter = { userType: 'student' };
    if (req.user.dept) {
      filter.dept = req.user.dept;
    }

    const students = await User.find(filter).select('-password');
    res.status(200).json({ success: true, data: students });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/students/:id
// @desc    Get student by ID
// @access  Private (CA, HOD, and the student themselves)
router.get('/:id', protect, async (req, res) => {
  try {
    const student = await User.findById(req.params.id).select('-password');
    
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Check if user is authorized to view this student
    if (req.user.userType === 'student' && req.user.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this student' });
    }

    // If CA or HOD, check if student is in their department
    if ((req.user.userType === 'ca' || req.user.userType === 'hod') && req.user.dept !== student.dept) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this student' });
    }

    // Get leave balance
    const leaveBalance = await LeaveBalance.findOne({ userId: student._id });

    res.status(200).json({
      success: true,
      data: {
        student,
        leaveBalance: {
          leaveRemaining: leaveBalance?.leaveRemaining || 10,
          odRemaining: leaveBalance?.odRemaining || 5
        }
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/students/:id/balance
// @desc    Get student leave balance
// @access  Private (CA, HOD, and the student themselves)
router.get('/:id/balance', protect, async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    
    if (!student || student.userType !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    
    if (req.user.userType === 'student' && req.user.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this student' });
    }

   
    if ((req.user.userType === 'ca' || req.user.userType === 'hod') && req.user.dept !== student.dept) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this student' });
    }

    
    let leaveBalance = await LeaveBalance.findOne({ userId: student._id });
    
    
    if (!leaveBalance) {
      leaveBalance = await LeaveBalance.create({
        userId: student._id
      });
    }

    res.status(200).json({
      success: true,
      data: {
        leaveRemaining: leaveBalance.leaveRemaining,
        odRemaining: leaveBalance.odRemaining
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;