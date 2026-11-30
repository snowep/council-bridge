'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  CircularProgress,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  Card,
  CardContent,
  Button,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
} from '@mui/material';
import {
  RefreshOutlined,
  VisibilityOutlined,
  AssignmentOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import type { Task, TaskStatus } from '@/types/api';

const TasksPage: React.FC = () => {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const [value, setValue] = useState(0);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  const statuses: TaskStatus[] = ['pending', 'in_progress', 'review', 'completed', 'cancelled', 'delegated', 'accepted'];

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  const handleChange = (_event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  };

  const fetchTasks = useCallback(async () => {
    if (!authContext) return;
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const response = await fetch('/api/tasks', { headers }).then(r => r.json());
      setTasks(Array.isArray(response?.tasks) ? response.tasks : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch tasks';
      setError(message);
      console.error('Tasks fetch error:', err);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [authContext]);

  useEffect(() => {
    if (authContext) {
      fetchTasks();
    }
  }, [authContext, fetchTasks]);

  const handleRefresh = () => {
    fetchTasks();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case 'completed': return 'success';
      case 'in_progress': return 'primary';
      case 'review': return 'info';
      case 'accepted': return 'success';
      case 'delegated': return 'secondary';
      case 'pending': return 'warning';
      case 'cancelled': return 'error';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (value === 0) return true;
    return task.status === statuses[value - 1];
  });

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!authContext) {
    return null;
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Alert severity="error" onClose={() => setError(null)} aria-live="polite">
          {error}
          <Button onClick={handleRefresh} startIcon={<RefreshOutlined />} size="small" sx={{ ml: 2 }}>
            Retry
          </Button>
        </Alert>
      </Box>
    );
  }

  const handleViewTask = (task: Task) => {
    setSelectedTask(task);
    setViewDialogOpen(true);
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Tasks</Typography>
        <Tooltip title="Refresh tasks">
          <IconButton onClick={handleRefresh} disabled={loading} aria-label="Refresh">
            <RefreshOutlined />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs
          value={value}
          onChange={handleChange}
          aria-label="tasks tabs"
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minWidth: '100%' }}
        >
          <Tab id="tasks-tab-0" label="All Tasks" icon={<AssignmentOutlined />} aria-controls="tasks-tabpanel-0" />
          {statuses.map((status, idx) => (
            <Tab
              key={status}
              id={`tasks-tab-${idx + 1}`}
              label={status.replace('_', ' ')}
              aria-controls={`tasks-tabpanel-${idx + 1}`}
            />
          ))}
        </Tabs>
      </Box>

      {filteredTasks.length === 0 ? (
        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          No tasks found
        </Typography>
      ) : (
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Task ID</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Assigned To</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Created By</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredTasks.map((task) => (
                <TableRow key={task.task_id} hover>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                    {task.task_id}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 300 }}>
                    {task.title}
                  </TableCell>
                  <TableCell>
                    {task.assigned_to_type}: {task.assigned_to_id}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={task.status.replace('_', ' ')}
                      size="small"
                      color={getStatusColor(task.status)}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={task.priority}
                      size="small"
                      color={getPriorityColor(task.priority)}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    {task.created_by_type}: {task.created_by_id}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                    {formatDate(task.created_at)}
                  </TableCell>
                  <TableCell>
                    <Tooltip title="View Details">
                      <IconButton onClick={() => handleViewTask(task)} aria-label="View details" size="small">
                        <VisibilityOutlined />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* View Task Details Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => { setViewDialogOpen(false); setSelectedTask(null); }}
        maxWidth="lg"
        fullWidth
        sx={{ '& .MuiDialog-paper': { maxHeight: '80vh', overflow: 'auto' } }}
      >
        {selectedTask && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6">{selectedTask.title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {selectedTask.task_id}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Chip
                  label={selectedTask.status.replace('_', ' ')}
                  size="small"
                  color={getStatusColor(selectedTask.status)}
                  variant="outlined"
                />
                <Chip
                  label={selectedTask.priority}
                  size="small"
                  color={getPriorityColor(selectedTask.priority)}
                  variant="outlined"
                />
              </Box>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Task Information</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Task ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedTask.task_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Title</Typography>
                        <Typography variant="body1">{selectedTask.title}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Description</Typography>
                        <Typography variant="body1">{selectedTask.description || '—'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Assigned To</Typography>
                        <Typography variant="body1">{selectedTask.assigned_to_type}: {selectedTask.assigned_to_id}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Created By</Typography>
                        <Typography variant="body1">{selectedTask.created_by_type}: {selectedTask.created_by_id}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Status</Typography>
                        <Chip
                          label={selectedTask.status.replace('_', ' ')}
                          size="small"
                          color={getStatusColor(selectedTask.status)}
                          variant="outlined"
                        />
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Priority</Typography>
                        <Chip
                          label={selectedTask.priority}
                          size="small"
                          color={getPriorityColor(selectedTask.priority)}
                          variant="outlined"
                        />
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Created</Typography>
                        <Typography variant="body1">{formatDate(selectedTask.created_at)}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Updated</Typography>
                        <Typography variant="body1">{formatDate(selectedTask.updated_at)}</Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setViewDialogOpen(false); setSelectedTask(null); }}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default TasksPage;