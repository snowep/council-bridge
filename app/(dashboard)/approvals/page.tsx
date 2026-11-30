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
  Divider,
  Button,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  InputAdornment,
} from '@mui/material';
import {
  SearchOutlined,
  RefreshOutlined,
  VisibilityOutlined,
  GavelOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import type { ApprovalRequest, ApprovalResponse, ApprovalStatus } from '@/types/api';

type ApprovalResponsesResponse = { responses: ApprovalResponse[] };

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
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const params = new URLSearchParams();
      if (searchValue) params.set('search', searchValue);
      const response = await fetch(`/api/approvals?${params.toString()}`, { headers }).then(r => r.json());
      setApprovals(Array.isArray(response?.approvals) ? response.approvals : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch approvals';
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
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const [approvalRes, responsesRes] = await Promise.all([
        fetch(`/api/approvals/${approvalId}`, { headers }).then(r => r.json()),
        fetch(`/api/approvals/${approvalId}/responses`, { headers }).then(r => r.json()),
      ]);
      setSelectedApproval(approvalRes.approval);
      setResponses(Array.isArray(responsesRes?.responses) ? responsesRes.responses : []);
      setViewDialogOpen(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch approval details';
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
                <TableCell>Approvers</TableCell>
                <TableCell>Expires</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredApprovals.map((approval) => (
                <TableRow key={approval.approval_id} hover>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem', maxWidth: 150 }}>
                    {approval.approval_id}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 200 }}>
                    {approval.title}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 300 }}>
                    {approval.description}
                  </TableCell>
                  <TableCell>
                    {approval.requester_type}: {approval.requester_id}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={approval.status}
                      size="small"
                      color={getStatusColor(approval.status)}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    {approval.current_approvers}/{approval.required_approvers}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                    {approval.expires_at ? formatDateTime(approval.expires_at) : <Typography variant="body2" color="text.secondary">—</Typography>}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                    {formatDate(approval.created_at)}
                  </TableCell>
                  <TableCell>
                    <Tooltip title="View Details">
                      <IconButton onClick={() => { setSelectedApproval(approval); setViewDialogOpen(true); }} aria-label="View details" size="small">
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
                  {selectedApproval.approval_id}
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
                          {selectedApproval.approval_id}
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
                        <Typography variant="body1">{selectedApproval.requester_type}: {selectedApproval.requester_id}</Typography>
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
                        <Typography variant="caption" color="text.secondary">Required Approvers</Typography>
                        <Typography variant="body1">{selectedApproval.required_approvers}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Current Approvers</Typography>
                        <Typography variant="body1">{selectedApproval.current_approvers}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Expires</Typography>
                        <Typography variant="body1">{selectedApproval.expires_at ? formatDateTime(selectedApproval.expires_at) : '—'}</Typography>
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
    </Box>
  );
};

export default ApprovalsPage;