import React, { useState, useEffect } from 'react';
import {
  Typography,
  Box,
  Card,
  CardContent,
  CardMedia,
  CardActions,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Paper,
  IconButton,
  Fab,
  LinearProgress
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CloudUpload as UploadIcon
} from '@mui/icons-material';
import { useDropzone } from 'react-dropzone';
import ApiService from '../services/apiService';
import { Content } from '../types';

interface ContentPageProps {
  showAlert: (message: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

const ContentPage: React.FC<ContentPageProps> = ({ showAlert }) => {
  const [content, setContent] = useState<Content[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingContent, setEditingContent] = useState<Content | null>(null);
  const [newContent, setNewContent] = useState({ title: '', message: '' });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    try {
      setLoading(true);
      const contentData = await ApiService.getUserContent();
      setContent(contentData);
    } catch (error: any) {
      showAlert('Failed to load content: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    const formData = new FormData();
    formData.append('media', file);
    formData.append('title', newContent.title);
    formData.append('message', newContent.message);

    try {
      setUploading(true);
      await ApiService.createContent(formData);
      showAlert('Content uploaded successfully!', 'success');
      setUploadDialogOpen(false);
      setNewContent({ title: '', message: '' });
      loadContent();
    } catch (error: any) {
      showAlert('Failed to upload content: ' + error.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'],
      'video/*': ['.mp4', '.avi', '.mov', '.quicktime']
    },
    multiple: false,
    maxSize: 10 * 1024 * 1024 // 10MB
  });

  const createTextContent = async () => {
    if (!newContent.message.trim()) {
      showAlert('Please enter a message', 'warning');
      return;
    }

    const formData = new FormData();
    formData.append('title', newContent.title);
    formData.append('message', newContent.message);
    formData.append('mediaType', 'text');

    try {
      setUploading(true);
      await ApiService.createContent(formData);
      showAlert('Text content created successfully!', 'success');
      setUploadDialogOpen(false);
      setNewContent({ title: '', message: '' });
      loadContent();
    } catch (error: any) {
      showAlert('Failed to create content: ' + error.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const updateContent = async () => {
    if (!editingContent) return;

    try {
      await ApiService.updateContent(editingContent.id, {
        title: newContent.title,
        message: newContent.message
      });
      showAlert('Content updated successfully!', 'success');
      setEditDialogOpen(false);
      setEditingContent(null);
      setNewContent({ title: '', message: '' });
      loadContent();
    } catch (error: any) {
      showAlert('Failed to update content: ' + error.message, 'error');
    }
  };

  const deleteContent = async (contentId: number) => {
    if (window.confirm('Are you sure you want to delete this content?')) {
      try {
        await ApiService.deleteContent(contentId);
        showAlert('Content deleted successfully!', 'success');
        loadContent();
      } catch (error: any) {
        showAlert('Failed to delete content: ' + error.message, 'error');
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading && content.length === 0) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>Content Library</Typography>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Content Library ({content.length})
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setUploadDialogOpen(true)}
        >
          Add Content
        </Button>
      </Box>

      {content.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <UploadIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            No content yet
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Upload photos, videos, or create text posts to get started.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setUploadDialogOpen(true)}
          >
            Add Your First Content
          </Button>
        </Paper>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
          {content.map((item) => (
            <div key={item.id}>
              <Card>
                {item.media_type !== 'text' && item.media_url && (
                  <CardMedia
                    component={item.media_type === 'video' ? 'video' : 'img'}
                    height="200"
                    src={`http://localhost:3001${item.media_url}`}
                    alt={item.title || 'Content'}
                    controls={item.media_type === 'video'}
                    sx={{ objectFit: 'cover' }}
                  />
                )}
                
                <CardContent>
                  <Typography variant="h6" noWrap>
                    {item.title || 'Untitled'}
                  </Typography>
                  
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      minHeight: '3.6em'
                    }}
                  >
                    {item.message || 'No description'}
                  </Typography>
                  
                  <Box mt={2} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="caption" color="text.secondary">
                      {item.media_type.toUpperCase()}
                      {item.file_size && ` • ${formatFileSize(item.file_size)}`}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(item.created_at).toLocaleDateString()}
                    </Typography>
                  </Box>
                </CardContent>
                
                <CardActions>
                  <Button
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => {
                      setEditingContent(item);
                      setNewContent({ title: item.title || '', message: item.message || '' });
                      setEditDialogOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={() => deleteContent(item.id)}
                  >
                    Delete
                  </Button>
                </CardActions>
              </Card>
            </div>
          ))}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onClose={() => setUploadDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Add New Content</DialogTitle>
        <DialogContent>
          <TextField
            margin="dense"
            label="Title (optional)"
            fullWidth
            variant="outlined"
            value={newContent.title}
            onChange={(e) => setNewContent({ ...newContent, title: e.target.value })}
            sx={{ mb: 2 }}
          />
          
          <TextField
            margin="dense"
            label="Message/Description"
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            value={newContent.message}
            onChange={(e) => setNewContent({ ...newContent, message: e.target.value })}
            sx={{ mb: 3 }}
          />

          <Box
            {...getRootProps()}
            sx={{
              border: '2px dashed #ccc',
              borderRadius: 2,
              p: 4,
              textAlign: 'center',
              cursor: 'pointer',
              bgcolor: isDragActive ? 'action.hover' : 'background.default',
              mb: 2
            }}
          >
            <input {...getInputProps()} />
            <UploadIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
            <Typography variant="h6" gutterBottom>
              {isDragActive ? 'Drop the file here' : 'Drag & drop a file here'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              or click to select a photo or video (max 10MB)
            </Typography>
          </Box>

          <Typography variant="body2" color="text.secondary" align="center">
            OR
          </Typography>

          <Box textAlign="center" mt={2}>
            <Button
              variant="outlined"
              onClick={createTextContent}
              disabled={uploading || !newContent.message.trim()}
            >
              Create Text Post
            </Button>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialogOpen(false)} disabled={uploading}>
            Cancel
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Content</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Title"
            fullWidth
            variant="outlined"
            value={newContent.title}
            onChange={(e) => setNewContent({ ...newContent, title: e.target.value })}
            sx={{ mb: 2 }}
          />
          
          <TextField
            margin="dense"
            label="Message"
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            value={newContent.message}
            onChange={(e) => setNewContent({ ...newContent, message: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={updateContent} variant="contained">
            Update
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ContentPage;
