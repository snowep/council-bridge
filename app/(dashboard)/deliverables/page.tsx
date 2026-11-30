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
  DescriptionOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import type { Deliverable, DeliverableStatus, ReviewerType } from '@/types/api';

const DeliverablesPage: React.FC = () => {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const [value, setValue] = useState(0);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [selectedDeliverable, setSelectedDeliverable] = useState<Deliverable | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  const statuses: DeliverableStatus[] = ['draft', 'submitted', 'accepted', 'rejected', 'revision_requested'];

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  const handleChange = (_event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  };

  const fetchDeliverables = useCallback(async () => {
    if (!authContext) return;
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const response = await fetch('/api/deliverables', { headers }).then(r => r.json());
      setDeliverables(Array.isArray(response?.deliverables) ? response.deliverables : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch deliverables';
      setError(message);
      console.error('Deliverables fetch error:', err);
      setDeliverables([]);
    } finally {
      setLoading(false);
    }
  }, [authContext]);

  useEffect(() => {
    if (authContext) {
      fetchDeliverables();
    }
  }, [authContext, fetchDeliverables]);

  const handleRefresh = () => {
    fetchDeliverables();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (status: DeliverableStatus) => {
    switch (status) {
      case 'accepted': return 'success';
      case 'rejected': return 'error';
      case 'revision_requested': return 'warning';
      case 'submitted': return 'info';
      case 'draft': return 'default';
      default: return 'default';
    }
  };

  const getReviewerTypeLabel = (type: ReviewerType | null) => {
    if (!type) return '—';
    return type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const filteredDeliverables = deliverables.filter(d => {
    if (value === 0) return true;
    return d.status === statuses[value - 1];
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

  const handleViewDeliverable = (deliverable: Deliverable) => {
    setSelectedDeliverable(deliverable);
    setViewDialogOpen(true);
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Deliverables</Typography>
        <Tooltip title="Refresh deliverables">
          <IconButton onClick={handleRefresh} disabled={loading} aria-label="Refresh">
            <RefreshOutlined />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs
          value={value}
          onChange={handleChange}
          aria-label="deliverables tabs"
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minWidth: '100%' }}
        >
          <Tab id="deliverables-tab-0" label="All Deliverables" icon={<DescriptionOutlined />} aria-controls="deliverables-tabpanel-0" />
          {statuses.map((status, idx) => (
            <Tab
              key={status}
              id={`deliverables-tab-${idx + 1}`}
              label={status.replace('_', ' ')}
              aria-controls={`deliverables-tab-${idx + 1}`}
            />
          ))}
        </Tabs>
      </Box>

      {filteredDeliverables.length === 0 ? (
        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          No deliverables found
        </Typography>
      ) : (
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Deliverable ID</TableCell>
                <TableCell>Task ID</TableCell>
                <TableCell>Version</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Quality Score</TableCell>
                <TableCell>Reviewer</TableCell>
                <TableCell>Submitted By</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredDeliverables.map((d) => (
                <TableRow key={d.deliverable_id} hover>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                    {d.deliverable_id}
                  </TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                    {d.task_id}
                  </TableCell>
                  <TableCell>{d.version}</TableCell>
                  <TableCell>
                    <Chip
                      label={d.status.replace('_', ' ')}
                      size="small"
                      color={getStatusColor(d.status)}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    {d.quality_score !== null ? (
                      <Chip label={d.quality_score.toFixed(1)} size="small" variant="outlined" />
                    ) : (
                      <Typography variant="body2" color="text.secondary">—</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {d.reviewer_type && d.reviewer_id ? (
                      <Typography variant="body2">
                        {d.reviewer_type}: {d.reviewer_id}
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary">—</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {`Submitted by ${d.submitted_by_type}: ${d.submitted_by_id}`}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                    {formatDate(d.created_at)}
                  </TableCell>
                  <TableCell>
                    <Tooltip title="View Details">
                      <IconButton onClick={() => handleViewDeliverable(d)} aria-label="View details" size="small">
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

      {/* View Deliverable Details Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => { setViewDialogOpen(false); setSelectedDeliverable(null); }}
        maxWidth="md"
        fullWidth
        sx={{ '& .MuiDialog-paper': { maxHeight: '80vh', overflow: 'auto' } }}
      >
        {selectedDeliverable && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6">Deliverable Details</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                  {selectedDeliverable.deliverable_id}
                </Typography>
              </Box>
              <Chip
                label={selectedDeliverable.status.replace('_', ' ')}
                size="small"
                color={getStatusColor(selectedDeliverable.status)}
                variant="outlined"
              />
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Deliverable Information</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Deliverable ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedDeliverable.deliverable_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Task ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedDeliverable.task_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Version</Typography>
                        <Typography variant="body1">{selectedDeliverable.version}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Status</Typography>
                        <Chip
                          label={selectedDeliverable.status.replace('_', ' ')}
                          size="small"
                          color={getStatusColor(selectedDeliverable.status)}
                          variant="outlined"
                        />
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Quality Score</Typography>
                        <Typography variant="body1">
                          {selectedDeliverable.quality_score !== null ? selectedDeliverable.quality_score.toFixed(1) : '—'}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Reviewer</Typography>
                        <Typography variant="body1">
                          {selectedDeliverable.reviewer_type && selectedDeliverable.reviewer_id
                            ? `${getReviewerTypeLabel(selectedDeliverable.reviewer_type)}: ${selectedDeliverable.reviewer_id}`
                            : '—'}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Submitted By</Typography>
                        <Typography variant="body1">
                          {selectedDeliverable.submitted_by_type}: {selectedDeliverable.submitted_by_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Founder Approved</Typography>
                        <Typography variant="body1">
                          {selectedDeliverable.founder_signature ? 'Yes' : 'No'}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Created</Typography>
                        <Typography variant="body1">{formatDate(selectedDeliverable.created_at)}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Updated</Typography>
                        <Typography variant="body1">{formatDate(selectedDeliverable.updated_at)}</Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>

                {/* Content */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Content</Typography>
                    <Typography variant="body2" sx={{
                      fontFamily: 'monospace',
                      fontSize: '0.75rem',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      bgcolor: 'action.hover',
                      p: 2,
                      borderRadius: 1
                    }}>
                      {selectedDeliverable.content}
                    </Typography>
                  </CardContent>
                </Card>

                {/* Revision Notes */}
                {selectedDeliverable.revision_notes && (
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Revision Notes</Typography>
                      <Typography variant="body1">{selectedDeliverable.revision_notes}</Typography>
                    </CardContent>
                  </Card>
                )}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setViewDialogOpen(false); setSelectedDeliverable(null); }}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default DeliverablesPage;