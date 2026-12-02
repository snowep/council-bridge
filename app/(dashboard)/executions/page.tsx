'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Tabs,
  Tab,
  Box,
  CircularProgress,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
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
  Snackbar,
  Stack,
} from '@mui/material';
import {
  PlayArrowOutlined,
  RefreshOutlined,
  CheckCircleOutlined,
  ErrorOutlined,
  ScheduleOutlined,
  CancelOutlined,
  VisibilityOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import type { ExecutionStatus, ExecutionRequest, ExecutionHistory } from '@/types/api';
import { apiGet, apiPost, getErrorMessage } from '@/lib/api-client';

const statusColors: Record<ExecutionStatus, 'success' | 'warning' | 'error' | 'info' | 'default'> = {
  completed: 'success',
  running: 'warning',
  approved: 'success',
  failed: 'error',
  proposed: 'info',
  permission_check: 'info',
  approval_required: 'warning',
  rejected: 'error',
  queued: 'info',
  cancelled: 'error',
};

const getStatusChip = (status: ExecutionStatus) => (
  <Chip
    label={status.replace(/_/g, ' ')}
    size="small"
    color={statusColors[status]}
    icon={
      status === 'completed' ? <CheckCircleOutlined fontSize="small" /> :
      status === 'approved' ? <CheckCircleOutlined fontSize="small" /> :
      status === 'failed' ? <ErrorOutlined fontSize="small" /> :
      status === 'cancelled' ? <CancelOutlined fontSize="small" /> : <ScheduleOutlined fontSize="small" />
    }
  />
);

const ExecutionsPage: React.FC = () => {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [executions, setExecutions] = useState<ExecutionRequest[]>([]);
  const [selectedExecution, setSelectedExecution] = useState<ExecutionRequest | null>(null);
  const [executionHistory, setExecutionHistory] = useState<ExecutionHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  // Action dialogs
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'execute' | 'cancel' | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity?: 'success' | 'error' | 'info' }>({ open: false, message: '' });

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  const handleChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const fetchExecutions = useCallback(async () => {
    if (!authContext) return;
    try {
      setLoading(true);
      setError(null);
      const response = await apiGet<{ executions: ExecutionRequest[] }>('/api/executions');
      setExecutions(Array.isArray(response.executions) ? response.executions : []);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to fetch executions');
      setError(message);
      console.error('Executions fetch error:', err);
      setExecutions([]);
    } finally {
      setLoading(false);
    }
  }, [authContext]);

  useEffect(() => {
    if (authContext) {
      fetchExecutions();
    }
  }, [authContext, fetchExecutions]);

  const fetchExecutionDetail = async (executionId: string) => {
    if (!authContext) return;
    try {
      const [detailRes, historyRes] = await Promise.all([
        apiGet<{ execution: ExecutionRequest }>(`/api/executions/${executionId}`),
        apiGet<{ history: ExecutionHistory[] }>(`/api/executions/${executionId}/history`),
      ]);
      setSelectedExecution(detailRes.execution);
      setExecutionHistory(Array.isArray(historyRes.history) ? historyRes.history : []);
      setViewDialogOpen(true);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to fetch execution details');
      setError(message);
      console.error('Execution details fetch error:', err);
    }
  };

  const handleRefresh = () => {
    fetchExecutions();
    if (selectedExecution) {
      fetchExecutionDetail(selectedExecution.execution_id);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  // Check if user is founder
  const isFounder = authContext?.owner_type === 'founder';

  // Execute action handler
  const handleExecuteAction = async () => {
    if (!selectedExecution || !pendingAction) return;

    setActionLoading(true);

    try {
      if (pendingAction === 'execute') {
        await apiPost<{ result: any }>(`/api/executions/${selectedExecution.execution_id}/execute`, {});
        setSnackbar({ open: true, message: 'Execution completed', severity: 'success' });
      } else if (pendingAction === 'cancel') {
        await apiPost<{ result: any }>(`/api/executions/${selectedExecution.execution_id}/cancel`, {
          error_message: 'Cancelled by user'
        });
        setSnackbar({ open: true, message: 'Execution cancelled', severity: 'info' });
      }

      // Refresh executions
      fetchExecutions();
      setViewDialogOpen(false);
    } catch (err: any) {
      const message = getErrorMessage(err, 'Action failed');
      setSnackbar({ open: true, message: message, severity: 'error' });
    } finally {
      setActionLoading(false);
      setPendingAction(null);
      setActionDialogOpen(false);
    }
  };

  // Get filtered executions by tab
  const tabStatuses: ExecutionStatus[] = ['approval_required', 'running', 'completed', 'failed', 'cancelled'];

  const getFilteredExecutions = (status: ExecutionStatus) => {
    return executions.filter(e => e.status === status);
  };

  // Get all pending executions for Pending tab
  const getPendingExecutions = () => {
    return executions.filter(e =>
      e.status === 'approval_required' ||
      e.status === 'queued' ||
      e.status === 'proposed' ||
      e.status === 'permission_check'
    );
  };

  // Check if action is available based on status
  const isActionAvailable = (status: ExecutionStatus): boolean => {
    if (status === 'running') return true; // Can cancel
    if (status === 'queued' || status === 'approved') return isFounder; // Founder can execute
    return false;
  };

  const handleActionClick = (execution: ExecutionRequest) => {
    if (execution.status === 'running') {
      setPendingAction('cancel');
      setActionDialogOpen(true);
    } else if ((execution.status === 'queued' || execution.status === 'approved') && isFounder) {
      setPendingAction('execute');
      setActionDialogOpen(true);
    }
  };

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

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Executions</Typography>
        <Tooltip title="Refresh executions">
          <IconButton onClick={handleRefresh} disabled={loading} aria-label="Refresh">
            <RefreshOutlined />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs
          value={tabValue}
          onChange={handleChange}
          aria-label="executions tabs"
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minWidth: '100%' }}
        >
          <Tab id="executions-tab-0" label={`Pending (${getPendingExecutions().length})`} icon={<ScheduleOutlined />} aria-controls="executions-tabpanel-0" />
          <Tab id="executions-tab-1" label={`Running (${getFilteredExecutions('running').length})`} icon={<PlayArrowOutlined />} aria-controls="executions-tabpanel-1" />
          <Tab id="executions-tab-2" label={`Completed (${getFilteredExecutions('completed').length})`} icon={<CheckCircleOutlined />} aria-controls="executions-tabpanel-2" />
          <Tab id="executions-tab-3" label={`Failed (${getFilteredExecutions('failed').length})`} icon={<ErrorOutlined />} aria-controls="executions-tabpanel-3" />
          <Tab id="executions-tab-4" label={`Cancelled (${getFilteredExecutions('cancelled').length})`} icon={<CancelOutlined />} aria-controls="executions-tabpanel-4" />
        </Tabs>
      </Box>

      {/* Status Tabs */}
      {tabValue < 5 && (
        <Box>
          {(tabValue === 0 ? getPendingExecutions() : getFilteredExecutions(tabStatuses[tabValue])).length === 0 ? (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              {tabValue === 0 ? 'No pending executions' : `No ${tabStatuses[tabValue].replace(/_/g, ' ')} executions found`}
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Execution ID</TableCell>
                    <TableCell>Task ID</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Requested By</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(tabValue === 0 ? getPendingExecutions() : getFilteredExecutions(tabStatuses[tabValue])).map((execution) => (
                    <TableRow key={execution.execution_id} hover>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        #{execution.execution_id.slice(0, 8)}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        #{execution.task_id.slice(0, 8)}
                      </TableCell>
                      <TableCell sx={{ maxWidth: 300 }}>
                        {execution.action_description}
                      </TableCell>
                      <TableCell>
                        {getStatusChip(execution.status)}
                      </TableCell>
                      <TableCell>
                        <Chip label={execution.requested_by_type} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                        {formatDate(execution.created_at)}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          {isActionAvailable(execution.status) && (
                            <Tooltip title={execution.status === 'running' ? 'Cancel execution' : 'Execute execution'}>
                              <IconButton
                                onClick={() => handleActionClick(execution)}
                                aria-label="Action"
                                size="small"
                              >
                                {execution.status === 'running' ? <CancelOutlined /> : <PlayArrowOutlined />}
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="View Details">
                            <IconButton onClick={() => fetchExecutionDetail(execution.execution_id)} aria-label="View details" size="small">
                              <VisibilityOutlined />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      )}

      {/* Action Confirmation Dialog */}
      <Dialog
        open={actionDialogOpen}
        onClose={() => setActionDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        {pendingAction && selectedExecution && (
          <>
            <DialogTitle>{pendingAction === 'execute' ? 'Execute Execution' : 'Cancel Execution'}</DialogTitle>
            <DialogContent>
              <Typography>
                {selectedExecution?.status === 'running' && 'Cancel this running execution?'}
                {selectedExecution?.status !== 'running' && isFounder && 'Execute this queued/approved execution?'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                <strong>ID:</strong> #{selectedExecution.execution_id.slice(0, 8)}
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setActionDialogOpen(false)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button
                onClick={handleExecuteAction}
                variant="contained"
                color={pendingAction === 'execute' ? 'success' : 'error'}
                disabled={actionLoading}
              >
                {pendingAction === 'execute' ? 'Execute' : 'Cancel'}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* View Execution Details Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="lg"
        fullWidth
        sx={{ '& .MuiDialog-paper': { maxHeight: '80vh', overflow: 'auto' } }}
      >
        {selectedExecution && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6">Execution Details</Typography>
                <Typography variant="body2" color="text.secondary">
                  #{selectedExecution.execution_id.slice(0, 8)} • {selectedExecution.status.replace(/_/g, ' ')}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                {getStatusChip(selectedExecution.status)}
              </Box>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {/* Execution Info */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Execution Information</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Execution ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedExecution.execution_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Task ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedExecution.task_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Description</Typography>
                        <Typography variant="body1">{selectedExecution.action_description}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Requested By</Typography>
                        <Typography variant="body1">{selectedExecution.requested_by_type}: {selectedExecution.requested_by_id}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Autonomy Level</Typography>
                        <Typography variant="body1">Level {selectedExecution.autonomy_level}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Created</Typography>
                        <Typography variant="body1">{formatDateTime(selectedExecution.created_at)}</Typography>
                      </Box>
                      {selectedExecution.started_at && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Started</Typography>
                          <Typography variant="body1">{formatDateTime(selectedExecution.started_at)}</Typography>
                        </Box>
                      )}
                      {selectedExecution.completed_at && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Completed</Typography>
                          <Typography variant="body1">{formatDateTime(selectedExecution.completed_at)}</Typography>
                        </Box>
                      )}
                    </Box>
                  </CardContent>
                </Card>

                {/* Action Payload */}
                {selectedExecution.action_payload && Object.keys(selectedExecution.action_payload).length > 0 && (
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Action Payload</Typography>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem', whiteSpace: 'pre-wrap', bgcolor: 'background.default', p: 2, borderRadius: 1, display: 'block', maxHeight: 300, overflow: 'auto' }}>
                        {JSON.stringify(selectedExecution.action_payload, null, 2)}
                      </Typography>
                    </CardContent>
                  </Card>
                )}

                {/* Result Payload */}
                {selectedExecution.result_payload && Object.keys(selectedExecution.result_payload).length > 0 && (
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Result Payload</Typography>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem', whiteSpace: 'pre-wrap', bgcolor: 'success.light', p: 2, borderRadius: 1, display: 'block', maxHeight: 300, overflow: 'auto' }}>
                        {JSON.stringify(selectedExecution.result_payload, null, 2)}
                      </Typography>
                    </CardContent>
                  </Card>
                )}

                {/* Error Message */}
                {selectedExecution.error_message && (
                  <Card>
                    <CardContent>
                      <Typography variant="h6" color="error.main" gutterBottom>Error</Typography>
                      <Typography variant="body2" color="error.main" sx={{ whiteSpace: 'pre-wrap', bgcolor: 'error.light', p: 2, borderRadius: 1, display: 'block' }}>
                        {selectedExecution.error_message}
                      </Typography>
                    </CardContent>
                  </Card>
                )}

                {/* Action Buttons in Dialog */}
                {isActionAvailable(selectedExecution.status) && (
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Actions</Typography>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        {selectedExecution.status === 'running' && (
                          <Button
                            variant="contained"
                            color="error"
                            onClick={() => {
                              setActionDialogOpen(false);
                              setPendingAction('cancel');
                              setActionDialogOpen(true);
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                        {(selectedExecution.status === 'queued' || selectedExecution.status === 'approved') && isFounder && (
                          <Button
                            variant="contained"
                            color="success"
                            onClick={() => {
                              setActionDialogOpen(false);
                              setPendingAction('execute');
                              setActionDialogOpen(true);
                            }}
                          >
                            Execute
                          </Button>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                )}

                {/* Execution History */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Execution History ({executionHistory.length})</Typography>
                    {executionHistory.length === 0 ? (
                      <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                        No history available
                      </Typography>
                    ) : (
                      <Stack spacing={1}>
                        {executionHistory.map((entry, idx) => (
                          <Paper key={entry.history_id || idx} sx={{ p: 2 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                  {entry.status_before} → {entry.status_after}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  By {entry.executed_by_type}: {entry.executed_by_id}
                                </Typography>
                              </Box>
                              <Typography variant="caption" color="text.secondary">
                                {formatDateTime(entry.recorded_at)}
                              </Typography>
                            </Box>
                            {entry.error_message && (
                              <Typography variant="body2" color="error.main" sx={{ mt: 1 }}>
                                {entry.error_message}
                              </Typography>
                            )}
                          </Paper>
                        ))}
                      </Stack>
                    )}
                  </CardContent>
                </Card>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      />
    </Box>
  );
};

export default ExecutionsPage;