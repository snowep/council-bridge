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
  BusinessOutlined,
  PeopleOutlined,
  AccountCircleOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import type { Division, StaffAgent, CouncilSeat } from '@/types/api';

const OrganizationPage: React.FC = () => {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const [value, setValue] = useState(0);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [staff, setStaff] = useState<StaffAgent[]>([]);
  const [seats, setSeats] = useState<CouncilSeat[]>([]);
  const [selectedDivision, setSelectedDivision] = useState<Division | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<StaffAgent | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<CouncilSeat | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  const handleChange = (_event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  };

  const fetchOrganization = useCallback(async () => {
    if (!authContext) return;
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const [divisionsRes, staffRes, seatsRes] = await Promise.all([
        fetch('/api/divisions', { headers }).then(r => r.json()),
        fetch('/api/staff', { headers }).then(r => r.json()),
        fetch('/api/council/seats', { headers }).then(r => r.json()),
      ]);
      setDivisions(Array.isArray(divisionsRes?.divisions) ? divisionsRes.divisions : []);
      setStaff(Array.isArray(staffRes?.staff) ? staffRes.staff : []);
      setSeats(Array.isArray(seatsRes?.seats) ? seatsRes.seats : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch organization data';
      setError(message);
      console.error('Organization fetch error:', err);
      setDivisions([]);
      setStaff([]);
      setSeats([]);
    } finally {
      setLoading(false);
    }
  }, [authContext]);

  useEffect(() => {
    if (authContext) {
      fetchOrganization();
    }
  }, [authContext, fetchOrganization]);

  const handleRefresh = () => {
    fetchOrganization();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getSeatStatusColor = (status: string) => {
    switch (status) {
      case 'permanent': return 'success';
      case 'replaceable': return 'warning';
      case 'vacant': return 'default';
      case 'candidate': return 'info';
      case 'approved': return 'primary';
      default: return 'default';
    }
  };

  const getStaffStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'default';
      case 'on_leave': return 'warning';
      default: return 'default';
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

  const handleViewDivision = (division: Division) => {
    setSelectedDivision(division);
    setSelectedStaff(null);
    setSelectedSeat(null);
    setViewDialogOpen(true);
  };

  const handleViewStaff = (agent: StaffAgent) => {
    setSelectedStaff(agent);
    setSelectedDivision(null);
    setSelectedSeat(null);
    setViewDialogOpen(true);
  };

  const handleViewSeat = (seat: CouncilSeat) => {
    setSelectedSeat(seat);
    setSelectedDivision(null);
    setSelectedStaff(null);
    setViewDialogOpen(true);
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Organization</Typography>
        <Tooltip title="Refresh organization data">
          <IconButton onClick={handleRefresh} disabled={loading} aria-label="Refresh">
            <RefreshOutlined />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs
          value={value}
          onChange={handleChange}
          aria-label="organization tabs"
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minWidth: '100%' }}
        >
          <Tab id="org-tab-0" label="Divisions" icon={<BusinessOutlined />} aria-controls="org-tabpanel-0" />
          <Tab id="org-tab-1" label="Staff" icon={<PeopleOutlined />} aria-controls="org-tabpanel-1" />
          <Tab id="org-tab-2" label="Council Seats" icon={<AccountCircleOutlined />} aria-controls="org-tabpanel-2" />
        </Tabs>
      </Box>

      {/* Divisions Tab */}
      {value === 0 && (
        <Box>
          {divisions.length === 0 ? (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No divisions found
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Division ID</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell>Head ID</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {divisions.map((division) => (
                    <TableRow key={division.division_id} hover>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {division.division_id}
                      </TableCell>
                      <TableCell>{division.name}</TableCell>
                      <TableCell sx={{ maxWidth: 300 }}>
                        {division.description || <Typography variant="body2" color="text.secondary">—</Typography>}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {division.head_staff_id || <Typography variant="body2" color="text.secondary">—</Typography>}
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                        {formatDate(division.created_at)}
                      </TableCell>
                      <TableCell>
                        <Tooltip title="View Details">
                          <IconButton onClick={() => handleViewDivision(division)} aria-label="View details" size="small">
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
        </Box>
      )}

      {/* Staff Tab */}
      {value === 1 && (
        <Box>
          {staff.length === 0 ? (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No staff agents found
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Staff ID</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Runtime</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Division</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {staff.map((agent) => (
                    <TableRow key={agent.staff_id} hover>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {agent.staff_id}
                      </TableCell>
                      <TableCell>{agent.name}</TableCell>
                      <TableCell>{agent.role}</TableCell>
                      <TableCell>
                        {Array.isArray(agent.runtime_instances) ? agent.runtime_instances.join(', ') : agent.runtime_instances || '—'}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={agent.status}
                          size="small"
                          color={getStaffStatusColor(agent.status)}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        {agent.division_id || <Typography variant="body2" color="text.secondary">—</Typography>}
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                        {formatDate(agent.created_at)}
                      </TableCell>
                      <TableCell>
                        <Tooltip title="View Details">
                          <IconButton onClick={() => handleViewStaff(agent)} aria-label="View details" size="small">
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
        </Box>
      )}

      {/* Council Seats Tab */}
      {value === 2 && (
        <Box>
          {seats.length === 0 ? (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No council seats found
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Seat ID</TableCell>
                    <TableCell>Label</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Assigned Persona</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {seats.map((seat) => (
                    <TableRow key={seat.seat_id} hover>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {seat.seat_id}
                      </TableCell>
                      <TableCell>{seat.name}</TableCell>
                      <TableCell>
                        <Chip
                          label={seat.status}
                          size="small"
                          color={getSeatStatusColor(seat.status)}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {seat.is_founder ? 'Founder' : <Typography variant="body2" color="text.secondary">Vacant</Typography>}
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                        {formatDate(seat.created_at)}
                      </TableCell>
                      <TableCell>
                        <Tooltip title="View Details">
                          <IconButton onClick={() => handleViewSeat(seat)} aria-label="View details" size="small">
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
        </Box>
      )}

      {/* View Details Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => { setViewDialogOpen(false); setSelectedDivision(null); setSelectedStaff(null); setSelectedSeat(null); }}
        maxWidth="lg"
        fullWidth
        sx={{ '& .MuiDialog-paper': { maxHeight: '80vh', overflow: 'auto' } }}
      >
        {selectedDivision && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6">Division Details</Typography>
                <Typography variant="body2" color="text.secondary">
                  {selectedDivision.division_id}
                </Typography>
              </Box>
              <Chip label="Division" size="small" variant="outlined" color="primary" />
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Division Information</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Division ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedDivision.division_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Name</Typography>
                        <Typography variant="body1">{selectedDivision.name}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Description</Typography>
                        <Typography variant="body1">{selectedDivision.description || '—'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Head Staff ID</Typography>
                        <Typography variant="body1" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedDivision.head_staff_id || '—'}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Created</Typography>
                        <Typography variant="body1">{formatDate(selectedDivision.created_at)}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Updated</Typography>
                        <Typography variant="body1">{formatDate(selectedDivision.updated_at)}</Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>

                {/* Staff in this division */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Staff Members ({staff.filter(s => s.division_id === selectedDivision.division_id).length})</Typography>
                    {staff.filter(s => s.division_id === selectedDivision.division_id).length === 0 ? (
                      <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                        No staff assigned to this division
                      </Typography>
                    ) : (
                      <Box>
                        {staff.filter(s => s.division_id === selectedDivision.division_id).map((agent) => (
                          <Box key={agent.staff_id} sx={{ p: 1, borderBottom: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 500 }}>{agent.name}</Typography>
                              <Typography variant="caption" color="text.secondary">{agent.staff_id} • {agent.role}</Typography>
                            </Box>
                            <Chip
                              label={agent.status}
                              size="small"
                              color={getStaffStatusColor(agent.status)}
                              variant="outlined"
                            />
                          </Box>
                        ))}
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setViewDialogOpen(false); setSelectedDivision(null); }}>Close</Button>
            </DialogActions>
          </>
        )}

        {selectedStaff && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6">Staff Agent Details</Typography>
                <Typography variant="body2" color="text.secondary">
                  {selectedStaff.staff_id}
                </Typography>
              </Box>
              <Chip label="Staff" size="small" variant="outlined" color="secondary" />
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Staff Information</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Staff ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedStaff.staff_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Name</Typography>
                        <Typography variant="body1">{selectedStaff.name}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Role</Typography>
                        <Typography variant="body1">{selectedStaff.role}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Runtime</Typography>
                        <Typography variant="body1">
                          {Array.isArray(selectedStaff.runtime_instances) ? selectedStaff.runtime_instances.join(', ') : selectedStaff.runtime_instances || '—'}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Status</Typography>
                        <Chip
                          label={selectedStaff.status}
                          size="small"
                          color={getStaffStatusColor(selectedStaff.status)}
                          variant="outlined"
                        />
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Division</Typography>
                        <Typography variant="body1">{selectedStaff.division_id || '—'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Created</Typography>
                        <Typography variant="body1">{formatDate(selectedStaff.created_at)}</Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setViewDialogOpen(false); setSelectedStaff(null); }}>Close</Button>
            </DialogActions>
          </>
        )}

        {selectedSeat && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6">Council Seat Details</Typography>
                <Typography variant="body2" color="text.secondary">
                  {selectedSeat.seat_id}
                </Typography>
              </Box>
              <Chip label="Seat" size="small" variant="outlined" color="info" />
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Seat Information</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Seat ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedSeat.seat_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Name</Typography>
                        <Typography variant="body1">{selectedSeat.name}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Status</Typography>
                        <Chip
                          label={selectedSeat.status}
                          size="small"
                          color={getSeatStatusColor(selectedSeat.status)}
                          variant="outlined"
                        />
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Assigned</Typography>
                        <Typography variant="body1">{selectedSeat.is_founder ? 'Founder' : 'Vacant'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Created</Typography>
                        <Typography variant="body1">{formatDate(selectedSeat.created_at)}</Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setViewDialogOpen(false); setSelectedSeat(null); }}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default OrganizationPage;