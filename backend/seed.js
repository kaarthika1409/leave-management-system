const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const LeaveBalance = require('./models/LeaveBalance');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/lmsclg')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Sample data
const users = [
  {
    name: 'John Doe',
    password: 'password123',
    userType: 'student',
    dept: 'CSE',
    year: '3'
  },
  {
    name: 'Jane Smith',
    password: 'password123',
    userType: 'student',
    dept: 'ECE',
    year: '2'
  },
  {
    name: 'Prof. Williams',
    password: 'password123',
    userType: 'ca',
    dept: 'CSE'
  },
  {
    name: 'Dr. Johnson',
    password: 'password123',
    userType: 'ca',
    dept: 'ECE'
  },
  {
    name: 'Dr. Brown',
    password: 'password123',
    userType: 'hod',
    dept: 'CSE'
  },
  {
    name: 'Dr. Davis',
    password: 'password123',
    userType: 'hod',
    dept: 'ECE'
  }
];

// Seed function
const seedDB = async () => {
  try {
    // Clear existing data
    await User.deleteMany({});
    await LeaveBalance.deleteMany({});
    
    console.log('Cleared existing data');
    
    // Create users
    for (const userData of users) {
      const user = await User.create(userData);
      console.log(`Created user: ${user.name} (${user.userType})`);
      
      // Create leave balance for students
      if (user.userType === 'student') {
        await LeaveBalance.create({
          userId: user._id
        });
        console.log(`Created leave balance for: ${user.name}`);
      }
    }
    
    console.log('Database seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run the seed function
seedDB();