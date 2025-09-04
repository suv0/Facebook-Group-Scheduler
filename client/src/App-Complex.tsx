import React, { useState, useEffect } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  CssBaseline,
  ThemeProvider,
  createTheme,
  Box,
  Alert,
  Snackbar
} from '@mui/material';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AuthService from './services/authService';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import GroupsPage from './pages/GroupsPage';
import ContentPage from './pages/ContentPage';
import SchedulePage from './pages/SchedulePage';
import Sidebar from './components/Sidebar';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
  typography: {
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 600,
    },
  },
});

interface AlertState {
  open: boolean;
  message: string;
  severity: 'success' | 'error' | 'warning' | 'info';
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<AlertState>({
    open: false,
    message: '',
    severity: 'info'
  });

  useEffect(() => {
    const checkAuth = async () => {
      if (AuthService.isAuthenticated()) {
        const isValid = await AuthService.verifyToken();
        setIsAuthenticated(isValid);
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
    showAlert('Successfully logged in!', 'success');
  };

  const handleLogout = () => {
    AuthService.logout();
    setIsAuthenticated(false);
    showAlert('Logged out successfully', 'info');
  };

  const showAlert = (message: string, severity: AlertState['severity'] = 'info') => {
    setAlert({ open: true, message, severity });
  };

  const handleCloseAlert = () => {
    setAlert({ ...alert, open: false });
  };

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          minHeight="100vh"
        >
          <Typography variant="h6">Loading...</Typography>
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        {!isAuthenticated ? (
          <LoginPage onLogin={handleLogin} showAlert={showAlert} />
        ) : (
          <Box sx={{ display: 'flex' }}>
            <Sidebar onLogout={handleLogout} />
            <Box component="main" sx={{ flexGrow: 1, bgcolor: 'background.default' }}>
              <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
                <Toolbar>
                  <Typography variant="h6" noWrap component="div">
                    Facebook Group Scheduler
                  </Typography>
                </Toolbar>
              </AppBar>
              <Toolbar />
              <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
                <Routes>
                  <Route path="/dashboard" element={<DashboardPage showAlert={showAlert} />} />
                  <Route path="/groups" element={<GroupsPage showAlert={showAlert} />} />
                  <Route path="/content" element={<ContentPage showAlert={showAlert} />} />
                  <Route path="/schedule" element={<SchedulePage showAlert={showAlert} />} />
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Container>
            </Box>
          </Box>
        )}

        <Snackbar
          open={alert.open}
          autoHideDuration={6000}
          onClose={handleCloseAlert}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            onClose={handleCloseAlert}
            severity={alert.severity}
            sx={{ width: '100%' }}
          >
            {alert.message}
          </Alert>
        </Snackbar>
      </Router>
    </ThemeProvider>
  );
}

export default App;
