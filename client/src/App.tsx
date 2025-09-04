import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AuthService from './services/authService';
import DashboardPage from './pages/DashboardPage';
import './App.css';

// Simple Login Component
const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);

  const handleFacebookLogin = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/auth/facebook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          accessToken: 'demo_token' // For demo purposes
        })
      });
      
      if (response.ok) {
        window.location.href = '/dashboard';
      } else {
        alert('Login failed - Please configure Facebook App credentials in .env files');
      }
    } catch (error) {
      alert('Login error - Please ensure backend server is running');
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: '400px', margin: '100px auto', padding: '20px', textAlign: 'center' }}>
      <h1>Facebook Group Scheduler</h1>
      <p>Manage and schedule posts to your Facebook groups automatically</p>
      
      <div style={{ margin: '40px 0' }}>
        <h3>🚀 Features</h3>
        <ul style={{ textAlign: 'left', display: 'inline-block' }}>
          <li>Facebook OAuth login</li>
          <li>Smart group categorization</li>
          <li>Content management</li>
          <li>Automated scheduling</li>
          <li>Rate limiting for safety</li>
        </ul>
      </div>

      <button 
        onClick={handleFacebookLogin}
        disabled={loading}
        style={{
          backgroundColor: '#1877f2',
          color: 'white',
          border: 'none',
          padding: '12px 24px',
          borderRadius: '6px',
          fontSize: '16px',
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.7 : 1
        }}
      >
        {loading ? 'Connecting...' : 'Login with Facebook'}
      </button>

      <div style={{ marginTop: '40px', fontSize: '14px', color: '#666' }}>
        <h4>⚠️ Setup Required</h4>
        <p>1. Create Facebook App at <a href="https://developers.facebook.com/" target="_blank" rel="noopener noreferrer">developers.facebook.com</a></p>
        <p>2. Add your App ID to server/.env and client/.env</p>
        <p>3. Configure OAuth redirect: http://localhost:3000/auth/callback</p>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is authenticated
    const token = localStorage.getItem('fb_scheduler_token');
    setIsAuthenticated(!!token);
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <div>Loading...</div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route 
          path="/" 
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />} 
        />
        <Route 
          path="/dashboard" 
          element={isAuthenticated ? <DashboardPage showAlert={(message, severity) => console.log(message, severity)} /> : <Navigate to="/" replace />} 
        />
        <Route 
          path="*" 
          element={<Navigate to={isAuthenticated ? "/dashboard" : "/"} replace />} 
        />
      </Routes>
    </Router>
  );
};

export default App;
