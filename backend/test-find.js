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
    
    // Define User schema (minimal for retrieval)
    const UserSchema = new mongoose.Schema({}, { strict: false });
    
    // Create User model
    const User = mongoose.model('User', UserSchema);
    
    // Find all users
    return User.find();
  })
  .then(users => {
    console.log('Users found in database:', users.length);
    users.forEach(user => {
      console.log(`User: ${user.name}, Type: ${user.userType}, Dept: ${user.dept}`);
    });
    
    // Define LeaveBalance schema (minimal for retrieval)
    const LeaveBalanceSchema = new mongoose.Schema({}, { strict: false });
    
    // Create LeaveBalance model
    const LeaveBalance = mongoose.model('LeaveBalance', LeaveBalanceSchema);
    
    // Find all leave balances
    return LeaveBalance.find();
  })
  .then(balances => {
    console.log('Leave balances found in database:', balances.length);
    balances.forEach(balance => {
      console.log(`Balance for user ID: ${balance.userId}, Leave: ${balance.leaveRemaining}, OD: ${balance.odRemaining}`);
    });
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });