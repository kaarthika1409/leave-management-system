const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// MongoDB connection string
const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/lmsclg';

// Connect to MongoDB
mongoose.connect(mongoURI)
  .then(() => {
    console.log('Connected to MongoDB successfully!');
    
    // Define User schema
    const UserSchema = new mongoose.Schema({
      name: {
        type: String,
        required: [true, 'Please add a name'],
        unique: true
      },
      password: {
        type: String,
        required: [true, 'Please add a password'],
        minlength: 6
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
    
    // Create User model
    const User = mongoose.model('User', UserSchema);
    
    // Create a test user
    return User.create({
      name: 'testuser',
      password: 'password123',
      userType: 'student',
      dept: 'CSE',
      year: 2
    });
  })
  .then(user => {
    console.log('Test user created successfully:', user);
    
    // Define LeaveBalance schema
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
    
    // Create LeaveBalance model
    const LeaveBalance = mongoose.model('LeaveBalance', LeaveBalanceSchema);
    
    // Create a leave balance for the test user
    return LeaveBalance.create({
      userId: user._id
    });
  })
  .then(leaveBalance => {
    console.log('Leave balance created successfully:', leaveBalance);
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    console.error('Error message:', err.message);
    console.error('Error code:', err.code);
    console.error('Error name:', err.name);
    
    // Check for duplicate key error
    if (err.code === 11000) {
      console.log('User already exists. Trying to find the user...');
      
      // Try to find the user
      const User = mongoose.model('User');
      return User.findOne({ name: 'testuser' })
        .then(user => {
          if (user) {
            console.log('Found existing user:', user);
            process.exit(0);
          } else {
            console.error('User not found despite duplicate key error');
            process.exit(1);
          }
        });
    } else {
      process.exit(1);
    }
  });