const mongoose = require('mongoose');

const LeaveSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  dept: {
    type: String,
    required: true,
    enum: ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL', 'ADMIN']
  },
  year: {
    type: Number,
    required: true,
    enum: [1, 2, 3, 4]
  },
  leaveType: {
    type: String,
    required: true,
    enum: ['Leave', 'Emergency Leave', 'OD']
  },
  reason: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  days: {
    type: Number,
    required: true,
    min: 1,
    max: 10
  },
  fileName: {
    type: String
  },
  fileUrl: {
    type: String
  },
  statusCA: {
    type: String,
    enum: ['Pending at CA', 'Approved by CA', 'Rejected by CA'],
    default: 'Pending at CA'
  },
  rejectReasonCA: {
    type: String,
    default: null
  },
  statusHOD: {
    type: String,
    enum: ['Not Available', 'Pending at HOD', 'Approved by HOD', 'Rejected by HOD'],
    default: 'Not Available'
  },
  rejectReasonHOD: {
    type: String,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Leave', LeaveSchema);