const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bodyParser = require('body-parser');

// Load environment variables
dotenv.config();

// Initialize express app
const app = express();

// Middleware
app.use(bodyParser.json());

// MongoDB connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/lmsclg')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Create a simple route to test frontend data
app.post('/test', async (req, res) => {
  console.log('Received data from frontend:', req.body);
  
  try {
    // Create a test model
    const TestSchema = new mongoose.Schema({
      name: String,
      email: String,
      age: Number,
      data: mongoose.Schema.Types.Mixed,
      createdAt: {
        type: Date,
        default: Date.now
      }
    });
    
    const Test = mongoose.model('TestFrontend', TestSchema);
    
    // Save the data from the frontend
    const testData = await Test.create({
      name: req.body.name || 'No Name',
      email: req.body.email || 'No Email',
      age: req.body.age || 0,
      data: req.body
    });
    
    console.log('Data saved to database:', testData);
    
    res.status(201).json({
      success: true,
      message: 'Data saved successfully',
      data: testData
    });
  } catch (error) {
    console.error('Error saving data:', error);
    res.status(500).json({
      success: false,
      message: 'Error saving data',
      error: error.message
    });
  }
});

// Start server
const PORT = 5001;
app.listen(PORT, () => {
  console.log(`Test server running on port ${PORT}`);
  console.log(`Send POST requests to http://localhost:${PORT}/test`);
});