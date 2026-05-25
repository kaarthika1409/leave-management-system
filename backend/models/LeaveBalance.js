const mongoose = require('mongoose');

const LeaveBalanceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  leaveRemaining: {
    type: Number,
    default: 10 
  },
  odRemaining: {
    type: Number,
    default: 5 
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('LeaveBalance', LeaveBalanceSchema);