const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/lmsclg')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    try {
      // Create a test user
      const testUser = {
        name: 'testuser' + Date.now(),
        password: 'password123',
        userType: 'student',
        dept: 'CSE',
        year: 2
      };
      
      console.log('Attempting to create user:', { ...testUser, password: '***' });
      
      const user = await User.create(testUser);
      console.log('User created successfully:', {
        id: user._id,
        name: user.name,
        userType: user.userType,
        dept: user.dept,
        year: user.year
      });
      
      // Find all users
      const users = await User.find().select('-password');
      console.log(`Found ${users.length} users in the database`);
      users.forEach(u => {
        console.log(`- ${u.name} (${u.userType}, ${u.dept})`);
      });
      
    } catch (error) {
      console.error('Error during test:', error);
    } finally {
      // Close the connection
      await mongoose.connection.close();
      console.log('MongoDB connection closed');
    }
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
  });