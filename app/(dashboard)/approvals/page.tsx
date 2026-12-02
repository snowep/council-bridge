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
  TextField,
  InputAdornment,
  Stack,
  Snackbar,
} from '@mui/material';
import {
  SearchOutlined,
  RefreshOutlined,
  VisibilityOutlined,
  GavelOutlined,
  ThumbUpOutlined,
  ThumbDownOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import type { ApprovalRequest, ApprovalResponse, ApprovalStatus } from '@/types/api';
import { apiGet, apiPost, getErrorMessage } from '@/lib/api-client';

const ApprovalsPage: React.FC = () => {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const [value, setValue] = useState(0);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRequest | null>(null);
  const [responses, setResponses] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchValue, setSearchValue] = useState('');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'approve' | 'reject' | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity?: 'success' | 'error' | 'info' }>({ open: false, message: '' });

  const statuses: ApprovalStatus[] = ['pending', 'approved', 'rejected', 'expired'];

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  const handleChange = (_event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  };

  const fetchApprovals = useCallback(async () => {
    if (!authContext) return;
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (searchValue) params.set('search', searchValue);
      const response = await apiGet<{ approvals: ApprovalRequest[] }>(`/api/approvals?${params.toString()}`);
      setApprovals(Array.isArray(response.approvals) ? response.approvals : []);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to fetch approvals');
      setError(message);
      console.error('Approvals fetch error:', err);
      setApprovals([]);
    } finally {
      setLoading(false);
    }
  }, [authContext, searchValue]);

  useEffect(() => {
    if (authContext) {
      fetchApprovals();
    }
  }, [authContext, fetchApprovals]);

  const fetchApprovalDetails = async (approvalId: string) => {
    if (!authContext) return;
    try {
      const [approvalRes, responsesRes] = await Promise.all([
        apiGet<{ approval: ApprovalRequest }>(`/api/approvals/${approvalId}`),
        apiGet<{ responses: ApprovalResponse[] }>(`/api/approvals/${approvalId}/responses`),
      ]);
      setSelectedApproval(approvalRes.approval);
      setResponses(Array.isArray(responsesRes.responses) ? responsesRes.responses : []);
      setViewDialogOpen(true);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to fetch approval details');
      setError(message);
      console.error('Approval details fetch error:', err);
    }
  };

  const handleRefresh = () => {
    fetchApprovals();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: ApprovalStatus) => {
    switch (status) {
      case 'approved': return 'success';
      case 'rejected': return 'error';
      case 'expired': return 'default';
      case 'pending': return 'warning';
      default: return 'default';
    }
  };

  const executeAction = async (approvalId: string, action: 'approve' | 'reject') => {
    if (!authContext) return;
    setActionLoading(true);
    try {
      await apiPost('/api/approvals/' + approvalId + '/' + (action === 'approve' ? 'approve' : 'reject'), {
        approved: action === 'approve',
        rejection_reason: action === 'reject' ? '' : undefined,
      });
      setSnackbar({ open: true, message: `Approval ${action}d`, severity: 'success' });
      fetchApprovals();
      setActionDialogOpen(false);
    } catch (err) {
      const message = getErrorMessage(err, `Failed to ${action} approval`);
      setSnackbar({ open: true, message, severity: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const filteredApprovals = approvals.filter(approval => {
    if (value === 0) return true;
    return approval.status === statuses[value - 1];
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

  const isFounder = authContext.owner_type === 'founder';
  const canAct = (status: ApprovalStatus) => status === 'pending';

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Approvals</Typography>
        <Tooltip title="Refresh approvals">
          <IconButton onClick={handleRefresh} disabled={loading} aria-label="Refresh">
            <RefreshOutlined />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ mb: 2 }}>
        <TextField
          placeholder="Search approvals..."
          size="small"
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          variant="outlined"
          sx={{ maxWidth: 400 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlined color="action" sx={{ mr: 1 }} />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs
          value={value}
          onChange={handleChange}
          aria-label="approvals tabs"
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minWidth: '100%' }}
        >
          <Tab id="approvals-tab-0" label="All Approvals" icon={<GavelOutlined />} aria-controls="approvals-tabpanel-0" />
          {statuses.map((status, idx) => (
            <Tab
              key={status}
              id={`approvals-tab-${idx + 1}`}
              label={status.charAt(0).toUpperCase() + status.slice(1)}
              aria-controls={`approvals-tabpanel-${idx + 1}`}
            />
          ))}
        </Tabs>
      </Box>

      {filteredApprovals.length === 0 ? (
        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          {searchValue ? 'No matching approvals found' : 'No approvals found'}
        </Typography>
      ) : (
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Approval ID</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Requester</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Deadline</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredApprovals.map((approval) => (
                <TableRow key={approval.approval_request_id} hover>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem', maxWidth: 150 }}>
                    #{approval.approval_request_id.slice(0, 8)}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 200 }}>
                    {approval.title}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 300 }}>
                    {approval.description}
                  </TableCell>
                  <TableCell>
                    {approval.requested_by_type}: {approval.requested_by_id}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={approval.status}
                      size="small"
                      color={getStatusColor(approval.status)}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                    {approval.deadline ? formatDateTime(approval.deadline) : '—'}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                    {formatDate(approval.created_at)}
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      {canAct(approval.status) && isFounder && (
                        <>
                          <Tooltip title="Approve">
                            <IconButton onClick={() => {
                              setPendingAction('approve');
                              setActionDialogOpen(true);
                            }} aria-label="Approve" size="small">
                              <ThumbUpOutlined />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Reject">
                            <IconButton onClick={() => {
                              setPendingAction('reject');
                              setActionDialogOpen(true);
                            }} aria-label="Reject" size="small">
                              <ThumbDownOutlined />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                      <Tooltip title="View Details">
                        <IconButton onClick={() => fetchApprovalDetails(approval.approval_request_id)} aria-label="View details" size="small">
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

      {/* Action Dialog */}
      <Dialog
        open={actionDialogOpen}
        onClose={() => setActionDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        {pendingAction && selectedApproval && (
          <>
            <DialogTitle>{pendingAction === 'approve' ? 'Approve Approval' : 'Reject Approval'}</DialogTitle>
            <DialogContent>
              <Typography>
                {selectedApproval.title}
              </Typography>
              {pendingAction === 'reject' && (
                <TextField
                  label="Rejection Reason"
                  multiline
                  rows={3}
                  fullWidth
                  sx={{ mt: 2 }}
                />
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setActionDialogOpen(false)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button
                onClick={() => executeAction(selectedApproval.approval_request_id, pendingAction)}
                variant="contained"
                color={pendingAction === 'approve' ? 'success' : 'error'}
                loading={actionLoading}
              >
                {pendingAction === 'approve' ? 'Approve' : 'Reject'}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* View Approval Details Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => { setViewDialogOpen(false); setSelectedApproval(null); setResponses([]); }}
        maxWidth="lg"
        fullWidth
        sx={{ '& .MuiDialog-paper': { maxHeight: '80vh', overflow: 'auto' } }}
      >
        {selectedApproval && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6">{selectedApproval.title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  #{selectedApproval.approval_request_id.slice(0, 8)}
                </Typography>
              </Box>
              <Chip
                label={selectedApproval.status}
                size="small"
                color={getStatusColor(selectedApproval.status)}
                variant="outlined"
              />
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Approval Information</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Approval ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          #{selectedApproval.approval_request_id.slice(0, 8)}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Title</Typography>
                        <Typography variant="body1">{selectedApproval.title}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Description</Typography>
                        <Typography variant="body1">{selectedApproval.description || '—'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Requester</Typography>
                        <Typography variant="body1">{selectedApproval.requested_by_type}: {selectedApproval.requested_by_id}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Status</Typography>
                        <Chip
                          label={selectedApproval.status}
                          size="small"
                          color={getStatusColor(selectedApproval.status)}
                          variant="outlined"
                        />
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Priority</Typography>
                        <Typography variant="body1">{selectedApproval.priority}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Deadline</Typography>
                        <Typography variant="body1">{selectedApproval.deadline ? formatDateTime(selectedApproval.deadline) : '—'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Created</Typography>
                        <Typography variant="body1">{formatDateTime(selectedApproval.created_at)}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Updated</Typography>
                        <Typography variant="body1">{formatDateTime(selectedApproval.updated_at)}</Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>

                {/* Payload */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Payload</Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.75rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {JSON.stringify(selectedApproval.payload, null, 2)}
                    </Typography>
                  </CardContent>
                </Card>

                {/* Responses */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Responses ({responses.length})</Typography>
                    {responses.length === 0 ? (
                      <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                        No responses yet
                      </Typography>
                    ) : (
                      <Box>
                        {responses.map((response) => (
                          <Box key={response.response_id} sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                  {response.responder_type}: {response.responder_id}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {formatDateTime(response.created_at)}
                                </Typography>
                              </Box>
                              <Chip
                                label={response.decision}
                                size="small"
                                color={response.decision === 'approve' ? 'success' : 'error'}
                                variant="outlined"
                              />
                            </Box>
                            {response.rationale && (
                              <Typography variant="body2" color="text.secondary">
                                {response.rationale}
                              </Typography>
                            )}
                          </Box>
                        ))}
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setViewDialogOpen(false); setSelectedApproval(null); setResponses([]); }}>Close</Button>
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

export default ApprovalsPage;