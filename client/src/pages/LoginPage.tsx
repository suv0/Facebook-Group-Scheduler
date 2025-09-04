import React, { useState } from 'react';
import {
  Box,
  Container,
  Paper,
  Typography,
  Button,
  Card,
  CardContent,
  CircularProgress
} from '@mui/material';
import { Facebook as FacebookIcon } from '@mui/icons-material';
import AuthService from '../services/authService';

interface LoginPageProps {
  onLogin: () => void;
  showAlert: (message: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

declare global {
  interface Window {
    FB: any;
    fbAsyncInit: () => void;
  }
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin, showAlert }) => {
  const [loading, setLoading] = useState(false);
  const [fbLoaded, setFbLoaded] = useState(false);

  React.useEffect(() => {
    // Load Facebook SDK
    if (!window.FB) {
      window.fbAsyncInit = function() {
        window.FB.init({
          appId: process.env.REACT_APP_FACEBOOK_APP_ID || 'your_app_id_here',
          cookie: true,
          xfbml: true,
          version: 'v18.0'
        });
        
        window.FB.AppEvents.logPageView();
        setFbLoaded(true);
      };

      // Load the SDK asynchronously
      (function(d, s, id){
        var js, fjs = d.getElementsByTagName(s)[0];
        if (d.getElementById(id)) {return;}
        js = d.createElement(s); js.id = id;
        (js as any).src = "https://connect.facebook.net/en_US/sdk.js";
        fjs.parentNode?.insertBefore(js, fjs);
      }(document, 'script', 'facebook-jssdk'));
    } else {
      setFbLoaded(true);
    }
  }, []);

  const handleFacebookLogin = () => {
    if (!fbLoaded || !window.FB) {
      showAlert('Facebook SDK not loaded. Please refresh the page.', 'error');
      return;
    }

    setLoading(true);

    window.FB.login((response: any) => {
      if (response.authResponse) {
        const accessToken = response.authResponse.accessToken;
        
        // Send token to backend
        AuthService.loginWithFacebook(accessToken)
          .then((result) => {
            if (result.success) {
              onLogin();
            } else {
              showAlert(result.error || 'Login failed', 'error');
            }
          })
          .catch((error) => {
            showAlert('Login failed: ' + error.message, 'error');
          })
          .finally(() => {
            setLoading(false);
          });
      } else {
        showAlert('Facebook login was cancelled', 'warning');
        setLoading(false);
      }
    }, { 
      scope: 'email,public_profile,groups_access_member_info,publish_to_groups' 
    });
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 2
      }}
    >
      <Container maxWidth="sm">
        <Paper elevation={10} sx={{ borderRadius: 4, overflow: 'hidden' }}>
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="h3" component="h1" gutterBottom color="primary" fontWeight="bold">
              FB Group Scheduler
            </Typography>
            
            <Typography variant="h6" color="text.secondary" paragraph>
              Automate your Facebook group posts with smart scheduling
            </Typography>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px', margin: '32px 0' }}>
              <div>
                <Card elevation={0} sx={{ textAlign: 'center', bgcolor: 'background.default' }}>
                  <CardContent>
                    <Typography variant="h6" color="primary" gutterBottom>
                      📱 Connect
                    </Typography>
                    <Typography variant="body2">
                      Link your Facebook account securely
                    </Typography>
                  </CardContent>
                </Card>
              </div>
              
              <div>
                <Card elevation={0} sx={{ textAlign: 'center', bgcolor: 'background.default' }}>
                  <CardContent>
                    <Typography variant="h6" color="primary" gutterBottom>
                      🎯 Organize
                    </Typography>
                    <Typography variant="body2">
                      Smart group categorization with AI
                    </Typography>
                  </CardContent>
                </Card>
              </div>
              
              <div>
                <Card elevation={0} sx={{ textAlign: 'center', bgcolor: 'background.default' }}>
                  <CardContent>
                    <Typography variant="h6" color="primary" gutterBottom>
                      ⚡ Schedule
                    </Typography>
                    <Typography variant="body2">
                      Safe, rate-limited posting
                    </Typography>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Button
              variant="contained"
              size="large"
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <FacebookIcon />}
              onClick={handleFacebookLogin}
              disabled={loading || !fbLoaded}
              sx={{
                bgcolor: '#1877f2',
                '&:hover': { bgcolor: '#166fe5' },
                py: 1.5,
                px: 4,
                fontSize: '1.1rem',
                textTransform: 'none',
                borderRadius: 3
              }}
            >
              {loading ? 'Connecting...' : 'Continue with Facebook'}
            </Button>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
              We only access your groups and posting permissions.
              <br />
              Your data is secure and never shared.
            </Typography>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default LoginPage;
