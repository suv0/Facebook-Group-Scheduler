import React, { useState, useEffect } from 'react';
import {
  Typography,
  Box,
  Button,
  Paper,
  Card,
  CardContent,
  CardActions,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControlLabel,
  Switch,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Fab,
  LinearProgress,
  Alert
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  Category as CategoryIcon,
  Edit as EditIcon,
  Sync as SyncIcon,
  Add as AddIcon
} from '@mui/icons-material';
import ApiService from '../services/apiService';
import { FacebookGroup, GroupCategory } from '../types';

interface GroupsPageProps {
  showAlert: (message: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

const GroupsPage: React.FC<GroupsPageProps> = ({ showAlert }) => {
  const [groups, setGroups] = useState<FacebookGroup[]>([]);
  const [categories, setCategories] = useState<GroupCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: '', description: '', color: '#1976d2' });
  const [editingGroup, setEditingGroup] = useState<FacebookGroup | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  useEffect(() => {
    loadGroups();
    loadCategories();
  }, []);

  const loadGroups = async () => {
    try {
      setLoading(true);
      const groupsData = await ApiService.getUserGroups();
      setGroups(groupsData);
    } catch (error: any) {
      showAlert('Failed to load groups: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const categoriesData = await ApiService.getCategories();
      setCategories(categoriesData);
    } catch (error: any) {
      showAlert('Failed to load categories: ' + error.message, 'error');
    }
  };

  const syncWithFacebook = async () => {
    try {
      setSyncing(true);
      const result = await ApiService.fetchFacebookGroups();
      showAlert(result.message || 'Groups synced successfully!', 'success');
      loadGroups();
    } catch (error: any) {
      showAlert('Failed to sync groups: ' + error.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const createCategory = async () => {
    try {
      await ApiService.createCategory(newCategory);
      showAlert('Category created successfully!', 'success');
      setNewCategory({ name: '', description: '', color: '#1976d2' });
      setCategoryDialogOpen(false);
      loadCategories();
    } catch (error: any) {
      showAlert('Failed to create category: ' + error.message, 'error');
    }
  };

  const updateGroupCategory = async (groupId: string, category: string) => {
    try {
      await ApiService.updateGroupCategory(groupId, category);
      showAlert('Group category updated!', 'success');
      loadGroups();
    } catch (error: any) {
      showAlert('Failed to update category: ' + error.message, 'error');
    }
  };

  const toggleGroupStatus = async (groupId: string) => {
    try {
      await ApiService.toggleGroupStatus(groupId);
      showAlert('Group status updated!', 'success');
      loadGroups();
    } catch (error: any) {
      showAlert('Failed to update group status: ' + error.message, 'error');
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

  const getCategoryColor = (categoryName: string) => {
    const category = categories.find(cat => cat.name === categoryName);
    return category?.color || '#1976d2';
  };

  if (loading && groups.length === 0) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>Groups</Typography>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Facebook Groups ({groups.length})
        </Typography>
        <Box>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadGroups}
            sx={{ mr: 1 }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={syncing ? <LinearProgress color="inherit" sx={{ width: 20, height: 20 }} /> : <SyncIcon />}
            onClick={syncWithFacebook}
            disabled={syncing}
          >
            {syncing ? 'Syncing...' : 'Sync with Facebook'}
          </Button>
        </Box>
      </Box>

      {groups.length === 0 ? (
        <Alert severity="info">
          <Typography variant="h6">No groups found</Typography>
          <Typography>
            Click "Sync with Facebook" to fetch your groups from Facebook.
          </Typography>
        </Alert>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {Object.entries(groupsByCategory).map(([categoryName, categoryGroups]) => (
            <div key={categoryName}>
              <Paper sx={{ p: 2 }}>
                <Box display="flex" alignItems="center" mb={2}>
                  <Chip
                    label={categoryName}
                    sx={{
                      bgcolor: getCategoryColor(categoryName),
                      color: 'white',
                      fontWeight: 'bold'
                    }}
                  />
                  <Typography variant="h6" sx={{ ml: 2 }}>
                    ({categoryGroups.length} groups)
                  </Typography>
                </Box>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                  {categoryGroups.map((group) => (
                    <div key={group.group_id}>
                      <Card
                        elevation={group.is_active ? 2 : 1}
                        sx={{
                          opacity: group.is_active ? 1 : 0.6,
                          border: group.is_active ? undefined : '1px dashed #ccc'
                        }}
                      >
                        <CardContent>
                          <Typography variant="h6" noWrap title={group.name}>
                            {group.name}
                          </Typography>
                          
                          <Typography variant="body2" color="text.secondary" noWrap>
                            {group.privacy} • {group.member_count?.toLocaleString()} members
                          </Typography>
                          
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              mt: 1,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden'
                            }}
                          >
                            {group.description || 'No description'}
                          </Typography>

                          <Box mt={2}>
                            <FormControlLabel
                              control={
                                <Switch
                                  checked={group.is_active}
                                  onChange={() => toggleGroupStatus(group.group_id)}
                                  size="small"
                                />
                              }
                              label="Active"
                            />
                          </Box>
                        </CardContent>
                        
                        <CardActions>
                          <Button
                            size="small"
                            startIcon={<EditIcon />}
                            onClick={() => {
                              setEditingGroup(group);
                              setEditDialogOpen(true);
                            }}
                          >
                            Edit Category
                          </Button>
                        </CardActions>
                      </Card>
                    </div>
                  ))}
                </div>
              </Paper>
            </div>
          ))}
        </div>
      )}

      {/* Floating Action Button for Creating Categories */}
      <Fab
        color="primary"
        aria-label="add category"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => setCategoryDialogOpen(true)}
      >
        <AddIcon />
      </Fab>

      {/* Create Category Dialog */}
      <Dialog open={categoryDialogOpen} onClose={() => setCategoryDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Category</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Category Name"
            fullWidth
            variant="outlined"
            value={newCategory.name}
            onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
            sx={{ mb: 2 }}
          />
          
          <TextField
            margin="dense"
            label="Description (optional)"
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            value={newCategory.description}
            onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
            sx={{ mb: 2 }}
          />
          
          <TextField
            margin="dense"
            label="Color"
            type="color"
            value={newCategory.color}
            onChange={(e) => setNewCategory({ ...newCategory, color: e.target.value })}
            sx={{ width: 100 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCategoryDialogOpen(false)}>Cancel</Button>
          <Button onClick={createCategory} variant="contained" disabled={!newCategory.name}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Group Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Group Category</DialogTitle>
        <DialogContent>
          <Typography variant="h6" gutterBottom>
            {editingGroup?.name}
          </Typography>
          
          <Typography variant="body2" paragraph>
            Select a category for this group:
          </Typography>
          
          <List>
            {categories.map((category) => (
              <ListItem
                key={category.name}
                sx={{ cursor: 'pointer' }}
                onClick={() => {
                  if (editingGroup) {
                    updateGroupCategory(editingGroup.group_id, category.name);
                    setEditDialogOpen(false);
                  }
                }}
              >
                <ListItemText
                  primary={category.name}
                  secondary={category.description}
                />
                <ListItemSecondaryAction>
                  <Box
                    sx={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      bgcolor: category.color
                    }}
                  />
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default GroupsPage;
