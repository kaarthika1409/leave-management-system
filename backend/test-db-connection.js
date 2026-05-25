const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Get MongoDB URI from environment variables
const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/lmsclg';

console.log('Attempting to connect to MongoDB at:', mongoURI);

// Connect to MongoDB
mongoose.connect(mongoURI, {
  serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
  socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
})
  .then(() => {
    console.log('Connected to MongoDB successfully!');
    console.log('Database name:', mongoose.connection.name);
    console.log('Database host:', mongoose.connection.host);
    console.log('Database port:', mongoose.connection.port);
    
    // Close the connection
    mongoose.connection.close();
    console.log('Connection closed');
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    console.error('Error details:', err.message);
    console.error('Error code:', err.code);
    console.error('Error name:', err.name);
  });