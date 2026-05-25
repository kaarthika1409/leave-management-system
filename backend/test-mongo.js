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
    console.log('MongoDB URI:', mongoURI);
    
    // Create a simple test model
    const TestSchema = new mongoose.Schema({
      name: String,
      createdAt: {
        type: Date,
        default: Date.now
      }
    });
    
    const Test = mongoose.model('Test', TestSchema);
    
    // Create a test document
    return Test.create({ name: 'Test Document' });
  })
  .then(doc => {
    console.log('Test document created successfully:', doc);
    process.exit(0);
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });