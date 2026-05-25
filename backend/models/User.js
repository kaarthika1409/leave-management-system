const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    unique: true
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false
  },
  userType: {
    type: String,
    enum: ['student', 'ca', 'hod', 'admin', 'superadmin'],
    required: [true, 'Please specify user type']
  },
  dept: {
    type: String,
    required: [true, 'Please specify department'],
    enum: ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL', 'ADMIN']
  },
  year: {
    type: Number,
    enum: [1, 2, 3, 4],
    required: function() {
      return this.userType === 'student';
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Encrypt password using bcrypt with detailed logging
UserSchema.pre('save', async function(next) {
  console.log('Pre-save hook triggered for user:', this._id);
  
  if (!this.isModified('password')) {
    console.log('Password not modified, skipping hashing');
    return next();
  }

  try {
    console.log('Hashing password...');
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    console.log('Password hashed successfully');
    next();
  } catch (error) {
    console.error('Error hashing password:', error);
    next(error);
  }
});


UserSchema.methods.comparePassword = async function(enteredPassword) {
  console.log('Comparing passwords for user:', this._id);
  try {
    const isMatch = await bcrypt.compare(enteredPassword, this.password);
    console.log('Password match result:', isMatch);
    return isMatch;
  } catch (error) {
    console.error('Error comparing passwords:', error);
    throw error;
  }
};

module.exports = mongoose.model('User', UserSchema);