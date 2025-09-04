import React, { useState, useEffect } from 'react';
import {
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  Chip,
  LinearProgress,
  Button,
  Alert
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  Schedule as ScheduleIcon,
  Group as GroupIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon
} from '@mui/icons-material';
import ApiService from '../services/apiService';
import { Analytics, QueueStatus, PostingStats, ScheduledPost } from '../types';

interface DashboardPageProps {
  showAlert: (message: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

const DashboardPage: React.FC<DashboardPageProps> = ({ showAlert }) => {
  const [analytics, setAnalytics] = useState<Analytics[]>([]);
  const [totals, setTotals] = useState({ scheduled: 0, successful: 0, failed: 0, groups: 0 });
  const [successRate, setSuccessRate] = useState('0');
  const [queueStatus, setQueueStatus] = useState<QueueStatus>({ pending: 0, posting: 0, posted: 0, failed: 0 });
  const [nextPost, setNextPost] = useState<ScheduledPost | null>(null);
  const [stats, setStats] = useState<PostingStats>({ total_posts: 0, successful_posts: 0, failed_posts: 0, pending_posts: 0 });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const [analyticsData, queueData, statsData, activityData] = await Promise.all([
        ApiService.getAnalytics(30),
        ApiService.getQueueStatus(),
        ApiService.getPostingStats(),
        ApiService.getRecentActivity(10)
      ]);

      setAnalytics(analyticsData.analytics);
      setTotals(analyticsData.totals);
      setSuccessRate(analyticsData.successRate);
      
      setQueueStatus({
        pending: queueData.pending || 0,
        posting: queueData.posting || 0,
        posted: queueData.posted || 0,
        failed: queueData.failed || 0
      });
      setNextPost(queueData.nextPost || null);
      
      setStats(statsData.overall);
      setRecentActivity(activityData);
      
    } catch (error: any) {
      showAlert('Failed to load dashboard data: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color?: string }> = 
    ({ title, value, icon, color = 'primary' }) => (
    <Card elevation={2}>
      <CardContent>
        <Box display="flex" alignItems="center">
          <Box sx={{ color: `${color}.main`, mr: 2 }}>
            {icon}
          </Box>
          <Box>
            <Typography variant="h4" component="div" color={color}>
              {value}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {title}
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>Dashboard</Typography>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <StatCard
          title="Total Posts"
          value={stats.total_posts}
          icon={<ScheduleIcon />}
          color="primary"
        />
        <StatCard
          title="Success Rate"
          value={`${successRate}%`}
          icon={<TrendingUpIcon />}
          color="success"
        />
        <StatCard
          title="Pending Posts"
          value={queueStatus.pending}
          icon={<ScheduleIcon />}
          color="warning"
        />
        <StatCard
          title="Failed Posts"
          value={queueStatus.failed}
          icon={<ErrorIcon />}
          color="error"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
        {/* Queue Status */}
        <div>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Posting Queue
            </Typography>
            
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" gutterBottom>
                Pending: {queueStatus.pending}
              </Typography>
              <LinearProgress 
                variant="determinate" 
                value={Math.min((queueStatus.pending / (queueStatus.pending + queueStatus.posted + queueStatus.failed)) * 100, 100)}
                sx={{ mb: 1 }}
              />
            </Box>

            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" gutterBottom>
                Posted: {queueStatus.posted}
              </Typography>
              <LinearProgress 
                variant="determinate" 
                value={Math.min((queueStatus.posted / (queueStatus.pending + queueStatus.posted + queueStatus.failed)) * 100, 100)}
                color="success"
                sx={{ mb: 1 }}
              />
            </Box>

            {nextPost && (
              <Alert severity="info" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  <strong>Next Post:</strong> {nextPost.title || 'Untitled'} 
                  {nextPost.scheduled_time && (
                    <span> at {new Date(nextPost.scheduled_time).toLocaleString()}</span>
                  )}
                </Typography>
              </Alert>
            )}
          </Paper>
        </div>

        {/* Recent Activity */}
        <div>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Recent Activity
            </Typography>
            
            <List dense>
              {recentActivity.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No recent activity
                </Typography>
              ) : (
                recentActivity.slice(0, 5).map((activity, index) => (
                  <ListItem key={index} divider>
                    <ListItemText
                      primary={
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography variant="body2">
                            {activity.title || activity.message?.substring(0, 50) + '...' || 'Untitled Post'}
                          </Typography>
                          <Chip
                            label={activity.status}
                            size="small"
                            color={
                              activity.status === 'posted' ? 'success' :
                              activity.status === 'failed' ? 'error' :
                              activity.status === 'posting' ? 'warning' : 'default'
                            }
                          />
                        </Box>
                      }
                      secondary={
                        <Typography variant="caption">
                          {activity.successful_groups || 0} of {activity.total_groups || 0} groups
                          {activity.posted_time && ` • ${new Date(activity.posted_time).toLocaleString()}`}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))
              )}
            </List>
          </Paper>
        </div>

        {/* Quick Actions */}
        <div style={{ gridColumn: '1 / -1' }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Quick Actions
            </Typography>
            
            <Box display="flex" gap={2} flexWrap="wrap">
              <Button 
                variant="contained" 
                onClick={() => window.location.href = '/content'}
                startIcon={<ScheduleIcon />}
              >
                Create New Post
              </Button>
              
              <Button 
                variant="outlined" 
                onClick={() => window.location.href = '/groups'}
                startIcon={<GroupIcon />}
              >
                Manage Groups
              </Button>
              
              <Button 
                variant="outlined" 
                onClick={loadDashboardData}
              >
                Refresh Data
              </Button>
            </Box>
          </Paper>
        </div>
      </div>
    </Box>
  );
};

export default DashboardPage;
