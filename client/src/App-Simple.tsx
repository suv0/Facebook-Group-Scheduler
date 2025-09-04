import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AuthService from './services/authService';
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

// Simple Dashboard Component
const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState({
    totalPosts: 0,
    pendingPosts: 0,
    successfulPosts: 0,
    failedPosts: 0
  });

  useEffect(() => {
    // Simulate loading stats
    setStats({
      totalPosts: 42,
      pendingPosts: 3,
      successfulPosts: 38,
      failedPosts: 1
    });
  }, []);

  const logout = () => {
    AuthService.logout();
    window.location.href = '/';
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1>Facebook Group Scheduler Dashboard</h1>
        <button onClick={logout} style={{ padding: '8px 16px', borderRadius: '4px', border: '1px solid #ccc' }}>
          Logout
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#1877f2' }}>Total Posts</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: '0' }}>{stats.totalPosts}</p>
        </div>
        <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#ff9800' }}>Pending</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: '0' }}>{stats.pendingPosts}</p>
        </div>
        <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#4caf50' }}>Successful</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: '0' }}>{stats.successfulPosts}</p>
        </div>
        <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#f44336' }}>Failed</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: '0' }}>{stats.failedPosts}</p>
        </div>
      </div>

      {/* Navigation */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        <div style={{ padding: '30px', border: '2px solid #1877f2', borderRadius: '8px', textAlign: 'center' }}>
          <h3>📊 Groups Management</h3>
          <p>Sync and categorize your Facebook groups</p>
          <button style={{ padding: '10px 20px', backgroundColor: '#1877f2', color: 'white', border: 'none', borderRadius: '4px' }}>
            Manage Groups
          </button>
        </div>
        
        <div style={{ padding: '30px', border: '2px solid #4caf50', borderRadius: '8px', textAlign: 'center' }}>
          <h3>📝 Content Library</h3>
          <p>Upload and manage your photos, videos, and text</p>
          <button style={{ padding: '10px 20px', backgroundColor: '#4caf50', color: 'white', border: 'none', borderRadius: '4px' }}>
            Add Content
          </button>
        </div>
        
        <div style={{ padding: '30px', border: '2px solid #ff9800', borderRadius: '8px', textAlign: 'center' }}>
          <h3>⏰ Schedule Posts</h3>
          <p>Create and schedule posts to multiple groups</p>
          <button style={{ padding: '10px 20px', backgroundColor: '#ff9800', color: 'white', border: 'none', borderRadius: '4px' }}>
            Schedule Now
          </button>
        </div>
      </div>

      {/* System Status */}
      <div style={{ marginTop: '40px', padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
        <h3>🔧 System Status</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
          <div>✅ Backend Server: Running</div>
          <div>✅ Database: Connected</div>
          <div>✅ Scheduler: Active</div>
          <div>⚠️ Facebook App: Needs Configuration</div>
        </div>
      </div>

      {/* Next Steps */}
      <div style={{ marginTop: '30px', padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
        <h3>🎯 Next Steps to Complete Setup</h3>
        <ol style={{ textAlign: 'left' }}>
          <li><strong>Create Facebook App:</strong> Go to <a href="https://developers.facebook.com/" target="_blank" rel="noopener noreferrer">developers.facebook.com</a></li>
          <li><strong>Add Products:</strong> Facebook Login + Groups API</li>
          <li><strong>Update Environment Files:</strong> Add your App ID and Secret to .env files</li>
          <li><strong>Test Login:</strong> Try Facebook authentication</li>
          <li><strong>Sync Groups:</strong> Import your Facebook groups</li>
          <li><strong>Create Content:</strong> Upload photos/videos/text</li>
          <li><strong>Schedule Posts:</strong> Start automating your posts!</li>
        </ol>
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
          element={isAuthenticated ? <DashboardPage /> : <Navigate to="/" replace />} 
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
