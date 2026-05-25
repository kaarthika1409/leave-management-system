const axios = require('axios');

// API URL
const API_URL = 'http://localhost:5000/api';

// Test login
async function testLogin() {
  try {
    console.log('Attempting to login with test user...');
    
    const response = await axios.post(`${API_URL}/auth/login`, {
      name: 'testuser',
      password: 'password123',
      userType: 'student'
    });
    
    console.log('Login successful!');
    console.log('Response:', JSON.stringify(response.data, null, 2));
    
    return response.data;
  } catch (error) {
    console.error('Login failed!');
    console.error('Error:', error.response ? error.response.data : error.message);
  }
}

// Run the test
testLogin();