import React, { useState, useEffect } from 'react';
import {
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  List,
  ListItem,
  ListItemText,
  Checkbox,
  TextField,
  Paper,
  LinearProgress,
  Alert,
  Stepper,
  Step,
  StepLabel
} from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  Schedule as ScheduleIcon,
  Send as SendIcon,
  Group as GroupIcon
} from '@mui/icons-material';
import ApiService from '../services/apiService';
import { Content, FacebookGroup, ScheduledPost } from '../types';

interface SchedulePageProps {
  showAlert: (message: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

const SchedulePage: React.FC<SchedulePageProps> = ({ showAlert }) => {
  const [content, setContent] = useState<Content[]>([]);
  const [groups, setGroups] = useState<FacebookGroup[]>([]);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  
  // Form state
  const [selectedContent, setSelectedContent] = useState<number | null>(null);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [scheduledTime, setScheduledTime] = useState<Date | null>(null);

  const steps = ['Select Content', 'Choose Groups', 'Set Schedule'];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [contentData, groupsData, postsData] = await Promise.all([
        ApiService.getUserContent(),
        ApiService.getUserGroups(),
        ApiService.getScheduledPosts()
      ]);
      
      setContent(contentData);
      setGroups(groupsData.filter(g => g.is_active));
      setScheduledPosts(postsData);
    } catch (error: any) {
      showAlert('Failed to load data: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (activeStep === 0 && !selectedContent) {
      showAlert('Please select content to schedule', 'warning');
      return;
    }
    if (activeStep === 1 && selectedGroups.length === 0) {
      showAlert('Please select at least one group', 'warning');
      return;
    }
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const handleSchedule = async () => {
    if (!selectedContent) {
      showAlert('Please select content', 'error');
      return;
    }
    
    if (selectedGroups.length === 0) {
      showAlert('Please select at least one group', 'error');
      return;
    }

    try {
      const scheduleData = {
        contentId: selectedContent,
        groupIds: selectedGroups,
        scheduledTime: scheduledTime?.toISOString()
      };

      await ApiService.schedulePost(scheduleData);
      showAlert(`Post scheduled for ${selectedGroups.length} groups!`, 'success');
      
      // Reset form
      setSelectedContent(null);
      setSelectedGroups([]);
      setSelectedCategory('');
      setScheduledTime(null);
      setActiveStep(0);
      setScheduleDialogOpen(false);
      
      loadData();
    } catch (error: any) {
      showAlert('Failed to schedule post: ' + error.message, 'error');
    }
  };

  const handleGroupSelection = (groupId: string) => {
    setSelectedGroups(prev =>
      prev.includes(groupId)
        ? prev.filter(id => id !== groupId)
        : [...prev, groupId]
    );
  };

  const handleCategorySelection = (category: string) => {
    const categoryGroups = groups
      .filter(g => g.custom_category === category)
      .map(g => g.group_id);
    
    const allSelected = categoryGroups.every(id => selectedGroups.includes(id));
    
    if (allSelected) {
      // Deselect all groups in this category
      setSelectedGroups(prev => prev.filter(id => !categoryGroups.includes(id)));
    } else {
      // Select all groups in this category
      setSelectedGroups(prev => {
        const combined = [...prev, ...categoryGroups];
        return Array.from(new Set(combined));
      });
    }
  };

  const cancelScheduledPost = async (postId: number) => {
    if (window.confirm('Are you sure you want to cancel this scheduled post?')) {
      try {
        await ApiService.cancelScheduledPost(postId);
        showAlert('Scheduled post cancelled', 'success');
        loadData();
      } catch (error: any) {
        showAlert('Failed to cancel post: ' + error.message, 'error');
      }
    }
  };

  const triggerPost = async (postId: number) => {
    if (window.confirm('Trigger this post immediately?')) {
      try {
        await ApiService.triggerPost(postId);
        showAlert('Post triggered for immediate posting', 'success');
        loadData();
      } catch (error: any) {
        showAlert('Failed to trigger post: ' + error.message, 'error');
      }
    }
  };

  const groupsByCategory = groups.reduce((acc, group) => {
    const category = group.custom_category || 'Uncategorized';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(group);
    return acc;
  }, {} as Record<string, FacebookGroup[]>);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'posted': return 'success';
      case 'failed': return 'error';
      case 'posting': return 'warning';
      default: return 'default';
    }
  };

  if (loading && content.length === 0) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>Schedule Posts</Typography>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4">
            Schedule Posts
          </Typography>
          <Button
            variant="contained"
            startIcon={<ScheduleIcon />}
            onClick={() => setScheduleDialogOpen(true)}
            disabled={content.length === 0 || groups.length === 0}
          >
            Schedule New Post
          </Button>
        </Box>

        {content.length === 0 && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            No content available. Please create some content first.
          </Alert>
        )}

        {groups.length === 0 && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            No active groups found. Please sync your Facebook groups first.
          </Alert>
        )}

        {/* Scheduled Posts */}
        <Typography variant="h5" gutterBottom>
          Scheduled Posts ({scheduledPosts.length})
        </Typography>

        {scheduledPosts.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <ScheduleIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              No scheduled posts
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Schedule your first post to get started.
            </Typography>
          </Paper>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {scheduledPosts.map((post) => (
              <div key={post.id}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="start">
                      <Box>
                        <Typography variant="h6">
                          {post.title || 'Untitled Post'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" paragraph>
                          {post.message?.substring(0, 150)}
                          {post.message && post.message.length > 150 && '...'}
                        </Typography>
                        
                        <Box display="flex" gap={1} alignItems="center" mb={2}>
                          <Chip
                            label={post.status}
                            color={getStatusColor(post.status) as any}
                            size="small"
                          />
                          <Typography variant="body2" color="text.secondary">
                            {post.total_groups} groups
                            {post.posted_groups ? ` • ${post.posted_groups} posted` : ''}
                            {post.failed_groups ? ` • ${post.failed_groups} failed` : ''}
                          </Typography>
                        </Box>

                        <Typography variant="body2" color="text.secondary">
                          {post.scheduled_time 
                            ? `Scheduled: ${new Date(post.scheduled_time).toLocaleString()}`
                            : 'Immediate posting'
                          }
                        </Typography>
                      </Box>

                      <Box>
                        {post.status === 'pending' && (
                          <>
                            <Button
                              size="small"
                              onClick={() => triggerPost(post.id)}
                              sx={{ mr: 1 }}
                            >
                              Post Now
                            </Button>
                            <Button
                              size="small"
                              color="error"
                              onClick={() => cancelScheduledPost(post.id)}
                            >
                              Cancel
                            </Button>
                          </>
                        )}
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        )}

        {/* Schedule Dialog */}
        <Dialog 
          open={scheduleDialogOpen} 
          onClose={() => setScheduleDialogOpen(false)} 
          maxWidth="md" 
          fullWidth
        >
          <DialogTitle>Schedule New Post</DialogTitle>
          <DialogContent>
            <Box sx={{ width: '100%', mb: 3 }}>
              <Stepper activeStep={activeStep}>
                {steps.map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
            </Box>

            {/* Step 1: Select Content */}
            {activeStep === 0 && (
              <Box>
                <Typography variant="h6" gutterBottom>
                  Select Content to Post
                </Typography>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                  {content.map((item) => (
                    <div key={item.id}>
                      <Card
                        sx={{
                          cursor: 'pointer',
                          border: selectedContent === item.id ? '2px solid primary.main' : '1px solid #ccc'
                        }}
                        onClick={() => setSelectedContent(item.id)}
                      >
                        <CardContent>
                          <Typography variant="h6" noWrap>
                            {item.title || 'Untitled'}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {item.message?.substring(0, 100)}
                            {item.message && item.message.length > 100 && '...'}
                          </Typography>
                          <Chip
                            label={item.media_type.toUpperCase()}
                            size="small"
                            sx={{ mt: 1 }}
                          />
                        </CardContent>
                      </Card>
                    </div>
                  ))}
                </div>
              </Box>
            )}

            {/* Step 2: Choose Groups */}
            {activeStep === 1 && (
              <Box>
                <Typography variant="h6" gutterBottom>
                  Select Groups ({selectedGroups.length} selected)
                </Typography>
                
                {Object.entries(groupsByCategory).map(([category, categoryGroups]) => (
                  <Paper key={category} sx={{ p: 2, mb: 2 }}>
                    <Box display="flex" alignItems="center" mb={1}>
                      <Checkbox
                        checked={categoryGroups.every(g => selectedGroups.includes(g.group_id))}
                        indeterminate={
                          categoryGroups.some(g => selectedGroups.includes(g.group_id)) &&
                          !categoryGroups.every(g => selectedGroups.includes(g.group_id))
                        }
                        onChange={() => handleCategorySelection(category)}
                      />
                      <Typography variant="h6">
                        {category} ({categoryGroups.length})
                      </Typography>
                    </Box>

                    <List dense>
                      {categoryGroups.map((group) => (
                        <ListItem key={group.group_id}>
                          <Checkbox
                            checked={selectedGroups.includes(group.group_id)}
                            onChange={() => handleGroupSelection(group.group_id)}
                          />
                          <ListItemText
                            primary={group.name}
                            secondary={`${group.privacy} • ${group.member_count?.toLocaleString()} members`}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                ))}
              </Box>
            )}

            {/* Step 3: Set Schedule */}
            {activeStep === 2 && (
              <Box>
                <Typography variant="h6" gutterBottom>
                  Set Schedule (Optional)
                </Typography>
                
                <Alert severity="info" sx={{ mb: 3 }}>
                  Leave empty to post immediately. Posts are automatically rate-limited for safety.
                </Alert>

                <DateTimePicker
                  label="Schedule Time"
                  value={scheduledTime}
                  onChange={(newValue) => setScheduledTime(newValue)}
                  slotProps={{
                    textField: { fullWidth: true }
                  }}
                  minDateTime={new Date()}
                />

                <Box mt={3}>
                  <Typography variant="body1" gutterBottom>
                    <strong>Summary:</strong>
                  </Typography>
                  <Typography variant="body2">
                    Content: {content.find(c => c.id === selectedContent)?.title || 'Untitled'}
                  </Typography>
                  <Typography variant="body2">
                    Groups: {selectedGroups.length} selected
                  </Typography>
                  <Typography variant="body2">
                    Schedule: {scheduledTime ? scheduledTime.toLocaleString() : 'Immediate'}
                  </Typography>
                </Box>
              </Box>
            )}
          </DialogContent>

          <DialogActions>
            <Button onClick={() => setScheduleDialogOpen(false)}>
              Cancel
            </Button>
            {activeStep > 0 && (
              <Button onClick={handleBack}>
                Back
              </Button>
            )}
            {activeStep < steps.length - 1 ? (
              <Button onClick={handleNext} variant="contained">
                Next
              </Button>
            ) : (
              <Button
                onClick={handleSchedule}
                variant="contained"
                startIcon={<SendIcon />}
                disabled={!selectedContent || selectedGroups.length === 0}
              >
                Schedule Post
              </Button>
            )}
          </DialogActions>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
};

export default SchedulePage;
