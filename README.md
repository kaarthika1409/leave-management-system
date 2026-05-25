# College Leave Management System

A full-stack application for managing student leave and OD requests in a college environment.

## Project Structure

- `frontend/`: React frontend application
- `backend/`: Node.js/Express backend API

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
   ```
   cd backend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Create a `.env` file with the following variables:
   ```
   MONGO_URI=mongodb://localhost:27017/lmsclg
   PORT=5000
   JWT_SECRET=your_jwt_secret_key_here
   ```

4. Start MongoDB (make sure MongoDB is installed on your system):
   ```
   # Windows
   net start MongoDB

   # macOS/Linux
   sudo systemctl start mongod
   ```

5. Start the backend server:
   ```
   npm run dev
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```
   cd frontend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Create a `.env` file with the following variables:
   ```
   VITE_API_URL=http://localhost:5000/api
   ```

4. Start the frontend development server:
   ```
   npm run dev
   ```

## Connecting Frontend to Backend

To connect the frontend to the backend, you need to modify the frontend code to use the API endpoints instead of localStorage. Here's how to do it:

1. Create an API service in the frontend:

```jsx
// src/services/api.js
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
```

2. Create authentication service:

```jsx
// src/services/auth.js
import api from './api';

export const login = async (credentials) => {
  try {
    const response = await api.post('/auth/login', credentials);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('currentUser', JSON.stringify(response.data.user));
      if (response.data.leaveBalance) {
        localStorage.setItem('leaveBalance', JSON.stringify(response.data.leaveBalance));
      }
    }
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Network error' };
  }
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('currentUser');
  localStorage.removeItem('leaveBalance');
};

export const getCurrentUser = async () => {
  try {
    const response = await api.get('/auth/me');
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Network error' };
  }
};
```

3. Create leave service:

```jsx
// src/services/leave.js
import api from './api';

export const getLeaveRequests = async () => {
  try {
    const response = await api.get('/leaves');
    return response.data.data;
  } catch (error) {
    throw error.response?.data || { message: 'Network error' };
  }
};

export const createLeaveRequest = async (leaveData) => {
  try {
    // If there's a file, use FormData
    if (leaveData.file) {
      const formData = new FormData();
      Object.keys(leaveData).forEach(key => {
        if (key === 'file') {
          formData.append('file', leaveData.file);
        } else {
          formData.append(key, leaveData[key]);
        }
      });
      
      const response = await api.post('/leaves', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } else {
      const response = await api.post('/leaves', leaveData);
      return response.data;
    }
  } catch (error) {
    throw error.response?.data || { message: 'Network error' };
  }
};

export const updateLeaveRequest = async (id, updateData) => {
  try {
    const response = await api.put(`/leaves/${id}`, updateData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Network error' };
  }
};

export const deleteLeaveRequest = async (id) => {
  try {
    const response = await api.delete(`/leaves/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Network error' };
  }
};

export const getLeaveBalance = async () => {
  try {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const response = await api.get(`/students/${user.id}/balance`);
    return response.data.data;
  } catch (error) {
    throw error.response?.data || { message: 'Network error' };
  }
};
```

4. Update the Login component to use the authentication service:

```jsx
// src/pages/Login.jsx
import { login } from '../services/auth';

// Inside the loginUser function
const loginUser = async () => {
  if (!name || !password) {
    alert('Please enter name and password!');
    return;
  }

  if (userType === 'student' && (!dept || !year)) {
    alert('Please enter department and year!');
    return;
  }

  try {
    const response = await login({
      name,
      password,
      userType,
      dept: userType === 'student' ? dept : '',
      year: userType === 'student' ? year : ''
    });

    alert('Login successful!');
    if (userType === 'student') {
      navigate('/student');
    } else if (userType === 'ca') {
      navigate('/admin');
    } else if (userType === 'hod') {
      navigate('/hod');
    }
  } catch (error) {
    alert(error.message || 'Login failed. Please try again.');
  }
};
```

5. Update the StudentDashboard component to use the leave service:

```jsx
// src/components/StudentDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLeaveRequests, createLeaveRequest, updateLeaveRequest, deleteLeaveRequest, getLeaveBalance } from '../services/leave';
import { logout } from '../services/auth';

// Inside the component
useEffect(() => {
  // Set body styles for full screen
  document.body.style.margin = '0';
  document.body.style.padding = '0';
  document.body.style.overflow = 'hidden';
  
  const fetchData = async () => {
    try {
      const storedStudent = JSON.parse(localStorage.getItem('currentStudent'));
      if (storedStudent) {
        setCurrentStudent(storedStudent);
      } else {
        alert('No student logged in. Redirecting to login.');
        navigate('/');
        return;
      }

      // Fetch leave requests
      const leaveRequests = await getLeaveRequests();
      setRequests(leaveRequests);

      // Fetch leave balance
      const balance = await getLeaveBalance();
      setLeaveRemaining(balance.leaveRemaining);
      setODRemaining(balance.odRemaining);
    } catch (error) {
      console.error('Error fetching data:', error);
      alert('Error loading data. Please try again.');
    }
  };

  fetchData();
  
  // Cleanup function to reset body styles when component unmounts
  return () => {
    document.body.style.margin = '';
    document.body.style.padding = '';
    document.body.style.overflow = '';
  };
}, [navigate]);

// Submit request function
const submitRequest = async () => {
  if (!leaveType || !reason || !date || !days || !year) {
    alert('Please fill all fields!');
    return;
  }

  if (leaveType === 'OD' && !file) {
    alert('Please upload proof for OD.');
    return;
  }

  const numDays = parseInt(days);
  if (leaveType === 'Leave' && numDays > leaveRemaining) {
    alert(`You have only ${leaveRemaining} leave days left.`);
    return;
  }
  if (leaveType === 'OD' && numDays > odRemaining) {
    alert(`You have only ${odRemaining} OD days left.`);
    return;
  }

  setIsLoading(true);
  
  try {
    const response = await createLeaveRequest({
      leaveType,
      reason,
      date,
      days: numDays,
      year,
      file
    });

    // Update state with new request and updated balance
    setRequests(prev => [...prev, response.data]);
    setLeaveRemaining(response.leaveBalance.leaveRemaining);
    setODRemaining(response.leaveBalance.odRemaining);

    alert('Leave request submitted successfully!');
    setLeaveType('');
    setReason('');
    setDate('');
    setDays('');
    setYear('');
    setFile(null);
  } catch (error) {
    alert(error.message || 'Failed to submit request. Please try again.');
  } finally {
    setIsLoading(false);
  }
};

// Cancel request function
const cancelRequest = async (id) => {
  try {
    const response = await deleteLeaveRequest(id);
    
    // Update state with updated balance and remove the request
    setRequests(prev => prev.filter(req => req._id !== id));
    setLeaveRemaining(response.leaveBalance.leaveRemaining);
    setODRemaining(response.leaveBalance.odRemaining);
  } catch (error) {
    alert(error.message || 'Failed to cancel request. Please try again.');
  }
};

// Save edit function
const saveEdit = async (id) => {
  try {
    const response = await updateLeaveRequest(id, editFields);
    
    // Update state with updated request and balance if days changed
    setRequests(prev => prev.map(req => 
      req._id === id ? response.data : req
    ));
    
    if (response.leaveBalance) {
      setLeaveRemaining(response.leaveBalance.leaveRemaining);
      setODRemaining(response.leaveBalance.odRemaining);
    }
    
    setEditId(null);
    setEditFields({});
  } catch (error) {
    alert(error.message || 'Failed to update request. Please try again.');
  }
};

// Logout function
const handleLogout = () => {
  logout();
  navigate('/');
};
```

6. Update the AdminDashboard (CA) component:

```jsx
// src/components/AdminDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLeaveRequests, updateLeaveRequest } from '../services/leave';
import { logout } from '../services/auth';

// Inside the component
useEffect(() => {
  // Set body styles for full screen
  document.body.style.margin = '0';
  document.body.style.padding = '0';
  document.body.style.overflow = 'hidden';
  
  const fetchData = async () => {
    try {
      // Fetch leave requests
      const leaveRequests = await getLeaveRequests();
      setRequests(leaveRequests);
    } catch (error) {
      console.error('Error fetching data:', error);
      alert('Error loading data. Please try again.');
    }
  };

  fetchData();
  
  // Cleanup function to reset body styles when component unmounts
  return () => {
    document.body.style.margin = '';
    document.body.style.padding = '';
    document.body.style.overflow = '';
  };
}, []);

// Update request status function
const updateRequestStatus = async (id, statusCA) => {
  try {
    const response = await updateLeaveRequest(id, { statusCA });
    
    // Update state with updated request
    setRequests(prev => prev.map(req => 
      req._id === id ? response.data : req
    ));
    
    alert(`Request marked as ${statusCA}`);
  } catch (error) {
    alert(error.message || 'Failed to update request status. Please try again.');
  }
};

// Logout function
const handleLogout = () => {
  logout();
  navigate('/');
};
```

7. Update the HODDashboard component:

```jsx
// src/components/HODDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLeaveRequests, updateLeaveRequest } from '../services/leave';
import { logout } from '../services/auth';

// Inside the component
useEffect(() => {
  // Set body styles for full screen
  document.body.style.margin = '0';
  document.body.style.padding = '0';
  document.body.style.overflow = 'hidden';
  
  const fetchData = async () => {
    try {
      // Fetch leave requests
      const leaveRequests = await getLeaveRequests();
      setHodRequests(leaveRequests);
      
      // Get HOD info
      const currentHOD = JSON.parse(localStorage.getItem('currentUser')) || {};
      setHodName(currentHOD.name || 'HOD Name');
      setHodDept(currentHOD.dept || 'Department');
    } catch (error) {
      console.error('Error fetching data:', error);
      alert('Error loading data. Please try again.');
    }
  };

  fetchData();
  
  // Cleanup function to reset body styles when component unmounts
  return () => {
    document.body.style.margin = '';
    document.body.style.padding = '';
    document.body.style.overflow = '';
  };
}, []);

// Handle approval function
const handleApproval = async (id, isApproved) => {
  try {
    const statusHOD = isApproved ? 'Approved by HOD' : 'Rejected by HOD';
    const response = await updateLeaveRequest(id, { statusHOD });
    
    // Update state with updated request
    setHodRequests(prev => prev.map(req => 
      req._id === id ? response.data : req
    ));
    
    alert(`Request has been ${isApproved ? 'approved' : 'rejected'} by HOD.`);
  } catch (error) {
    alert(error.message || 'Failed to update request status. Please try again.');
  }
};

// Logout function
const handleLogout = () => {
  logout();
  navigate('/');
};
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Students
- `GET /api/students` - Get all students (CA and HOD only)
- `GET /api/students/:id` - Get student by ID
- `GET /api/students/:id/balance` - Get student leave balance

### Leave Requests
- `POST /api/leaves` - Create a new leave request (Students only)
- `GET /api/leaves` - Get all leave requests (filtered by user type)
- `GET /api/leaves/:id` - Get leave request by ID
- `PUT /api/leaves/:id` - Update leave request
- `DELETE /api/leaves/:id` - Delete leave request (Students only)

### Users
- `GET /api/users/ca` - Get all class advisors (HOD only)
- `GET /api/users/hod` - Get all HODs (Admin only)
- `GET /api/users/dept/:dept` - Get all users in a department (CA and HOD only)