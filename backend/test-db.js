const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Define a simple test schema
const TestSchema = new mongoose.Schema({
  name: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Test = mongoose.model('Test', TestSchema);

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/lmsclg')
  .then(async () => {
    console.log('Connected to MongoDB');
    console.log('MongoDB URI:', process.env.MONGO_URI || 'mongodb://localhost:27017/lmsclg');
    console.log('Database name:', mongoose.connection.name);
    console.log('Database host:', mongoose.connection.host);
    console.log('Database port:', mongoose.connection.port);
    
    try {
      // Create a test document
      const testDoc = await Test.create({ name: 'Test Document' });
      console.log('Created test document:', testDoc);
      
      // Retrieve all test documents
      const allDocs = await Test.find();
      console.log('All test documents:', allDocs);
      
      console.log('Test completed successfully');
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
    console.error('Error details:', err.message);
    console.error('Error code:', err.code);
    console.error('Error name:', err.name);
  });