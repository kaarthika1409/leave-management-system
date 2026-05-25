const express = require('express');
const router = express.Router();
const Leave = require('../models/Leave');
const User = require('../models/User');
const LeaveBalance = require('../models/LeaveBalance');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Set up multer storage
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    const uploadDir = './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const filetypes = /pdf|doc|docx|jpg|jpeg|png/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDF, DOC, DOCX, JPG, JPEG, and PNG files are allowed!'));
  }
};

// Initialize upload
const upload = multer({
  storage: storage,
  limits: { fileSize: 5000000 }, // 5MB limit
  fileFilter: fileFilter
});

// @route   POST /api/leaves
// @desc    Create a new leave request
// @access  Private (Students only)
router.post('/', protect, authorize('student'), upload.single('file'), async (req, res) => {
  try {
    const { leaveType, reason, date, days, year } = req.body;
    
    // Validate input
    if (!leaveType || !reason || !date || !days || !year) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    // Check if OD request has a file
    if (leaveType === 'OD' && !req.file) {
      return res.status(400).json({ success: false, message: 'Please upload proof for OD' });
    }

    // Check leave balance
    const leaveBalance = await LeaveBalance.findOne({ userId: req.user.id });
    if (!leaveBalance) {
      return res.status(404).json({ success: false, message: 'Leave balance not found' });
    }

    const numDays = parseInt(days);
    if (leaveType === 'Leave' && numDays > leaveBalance.leaveRemaining) {
      return res.status(400).json({ 
        success: false, 
        message: `You have only ${leaveBalance.leaveRemaining} leave days left` 
      });
    }
    
    if (leaveType === 'OD' && numDays > leaveBalance.odRemaining) {
      return res.status(400).json({ 
        success: false, 
        message: `You have only ${leaveBalance.odRemaining} OD days left` 
      });
    }

    // Create leave request
    const leave = await Leave.create({
      userId: req.user.id,
      name: req.user.name,
      dept: req.user.dept,
      year,
      leaveType,
      reason,
      date,
      days: numDays,
      fileName: req.file ? req.file.originalname : null,
      fileUrl: req.file ? `/uploads/${req.file.filename}` : null,
      statusCA: 'Pending at CA',
      statusHOD: 'Not Available'
    });

    // Update leave balance
    if (leaveType === 'Leave') {
      leaveBalance.leaveRemaining -= numDays;
    } else {
      leaveBalance.odRemaining -= numDays;
    }
    leaveBalance.updatedAt = Date.now();
    await leaveBalance.save();

    res.status(201).json({
      success: true,
      data: leave,
      leaveBalance: {
        leaveRemaining: leaveBalance.leaveRemaining,
        odRemaining: leaveBalance.odRemaining
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/leaves
// @desc    Get all leave requests
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    let leaves;

    // Filter based on user type
    if (req.user.userType === 'student') {
      // Students can only see their own requests
      leaves = await Leave.find({ userId: req.user.id }).sort('-createdAt');
    } else if (req.user.userType === 'ca') {
      // CA can see requests from their department
      leaves = await Leave.find({ dept: req.user.dept }).sort('-createdAt');
    } else if (req.user.userType === 'hod') {
      // HOD can see requests from their department that have been approved by CA
      leaves = await Leave.find({ 
        dept: req.user.dept,
        statusCA: 'Approved by CA'
      }).sort('-createdAt');
    }

    res.status(200).json({ success: true, data: leaves });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/leaves/:id
// @desc    Get leave request by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);
    
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    // Check if user is authorized to view this leave request
    if (req.user.userType === 'student' && leave.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this leave request' });
    }

    // If CA or HOD, check if leave is from their department
    if ((req.user.userType === 'ca' || req.user.userType === 'hod') && leave.dept !== req.user.dept) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this leave request' });
    }

    // If HOD, check if leave has been approved by CA
    if (req.user.userType === 'hod' && leave.statusCA !== 'Approved by CA') {
      return res.status(403).json({ success: false, message: 'Not authorized to view this leave request' });
    }

    res.status(200).json({ success: true, data: leave });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   PUT /api/leaves/:id
// @desc    Update leave request
// @access  Private (Student can update their own requests, CA and HOD can update status)
router.put('/:id', protect, async (req, res) => {
  try {
    let leave = await Leave.findById(req.params.id);
    
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    // Check if user is authorized to update this leave request
    if (req.user.userType === 'student') {
      // Students can only update their own requests
      if (leave.userId.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this leave request' });
      }

      // Students can only update reason and days
      const { reason, days } = req.body;
      
      if (reason) leave.reason = reason;
      
      if (days) {
        const newDays = parseInt(days);
        const oldDays = leave.days;
        const diff = newDays - oldDays;
        
        // Update leave balance if days changed
        if (diff !== 0) {
          const leaveBalance = await LeaveBalance.findOne({ userId: req.user.id });
          
          if (leave.leaveType === 'Leave') {
            if (diff > 0 && diff > leaveBalance.leaveRemaining) {
              return res.status(400).json({ 
                success: false, 
                message: `You have only ${leaveBalance.leaveRemaining} leave days left` 
              });
            }
            leaveBalance.leaveRemaining -= diff;
          } else {
            if (diff > 0 && diff > leaveBalance.odRemaining) {
              return res.status(400).json({ 
                success: false, 
                message: `You have only ${leaveBalance.odRemaining} OD days left` 
              });
            }
            leaveBalance.odRemaining -= diff;
          }
          
          leaveBalance.updatedAt = Date.now();
          await leaveBalance.save();
          
          leave.days = newDays;
        }
      }
    } else if (req.user.userType === 'ca') {
      // CA can only update statusCA
      if (leave.dept !== req.user.dept) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this leave request' });
      }
      
      const { statusCA } = req.body;
      if (statusCA) {
        leave.statusCA = statusCA;
        
        // If rejected, return leave days to student
        if (statusCA === 'Rejected by CA') {
          const leaveBalance = await LeaveBalance.findOne({ userId: leave.userId });
          
          if (leave.leaveType === 'Leave') {
            leaveBalance.leaveRemaining += leave.days;
          } else {
            leaveBalance.odRemaining += leave.days;
          }
          
          leaveBalance.updatedAt = Date.now();
          await leaveBalance.save();
        }
      }
    } else if (req.user.userType === 'hod') {
      // HOD can only update statusHOD
      if (leave.dept !== req.user.dept || leave.statusCA !== 'Approved by CA') {
        return res.status(403).json({ success: false, message: 'Not authorized to update this leave request' });
      }
      
      const { statusHOD } = req.body;
      if (statusHOD) {
        leave.statusHOD = statusHOD;
        
        // If rejected, return leave days to student
        if (statusHOD === 'Rejected by HOD') {
          const leaveBalance = await LeaveBalance.findOne({ userId: leave.userId });
          
          if (leave.leaveType === 'Leave') {
            leaveBalance.leaveRemaining += leave.days;
          } else {
            leaveBalance.odRemaining += leave.days;
          }
          
          leaveBalance.updatedAt = Date.now();
          await leaveBalance.save();
        }
      }
    }

    await leave.save();

    res.status(200).json({ success: true, data: leave });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   DELETE /api/leaves/:id
// @desc    Delete leave request
// @access  Private (Students only)
router.delete('/:id', protect, authorize('student'), async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);
    
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    
    if (leave.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this leave request' });
    }

    
    const leaveBalance = await LeaveBalance.findOne({ userId: req.user.id });
    
    if (leave.leaveType === 'Leave') {
      leaveBalance.leaveRemaining += leave.days;
    } else {
      leaveBalance.odRemaining += leave.days;
    }
    
    leaveBalance.updatedAt = Date.now();
    await leaveBalance.save();

    
    if (leave.fileUrl) {
      const filePath = path.join(__dirname, '..', leave.fileUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Leave.deleteOne({ _id: leave._id });

    res.status(200).json({ 
      success: true, 
      message: 'Leave request deleted',
      leaveBalance: {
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