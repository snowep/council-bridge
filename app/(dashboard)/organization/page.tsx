'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Chip,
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
  BusinessOutlined,
  PeopleOutlined,
  AccountCircleOutlined,
  GroupOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import { DataTable, type Column } from '@/components/organisms/data-display/DataTable';
import { LoadingState } from '@/components/atoms/feedback/LoadingState';
import { ErrorState } from '@/components/atoms/feedback/ErrorState';
import type { Division, StaffAgent, CouncilSeat } from '@/types/api';
import { apiGet, getErrorMessage } from '@/lib/api-client';

// Type definitions for table rows
interface DivisionRow {
  division_id: string;
  name: string;
  description: string;
  head_staff_id: string;
  created_at: string;
}

interface StaffRow {
  staff_id: string;
  name: string;
  role: string;
  runtime: string;
  status: string;
  division_id: string;
  created_at: string;
}

interface SeatRow {
  seat_id: string;
  name: string;
  status: string;
  is_founder: boolean;
  created_at: string;
}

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
      const [divisionsRes, staffRes, seatsRes] = await Promise.all([
        apiGet<{ divisions: Division[] }>('/api/divisions'),
        apiGet<{ staff: StaffAgent[] }>('/api/staff'),
        apiGet<{ seats: CouncilSeat[] }>('/api/council/seats'),
      ]);
      setDivisions(Array.isArray(divisionsRes.divisions) ? divisionsRes.divisions : []);
      setStaff(Array.isArray(staffRes.staff) ? staffRes.staff : []);
      setSeats(Array.isArray(seatsRes.seats) ? seatsRes.seats : []);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to fetch organization data');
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

  // Table columns using atomic DataTable
  const divisionColumns: Column<DivisionRow>[] = [
    { key: 'division_id', label: 'Division ID', width: 150 },
    { key: 'name', label: 'Name' },
    { key: 'description', label: 'Description', width: 200 },
    { key: 'head_staff_id', label: 'Head ID', width: 120 },
    { key: 'created_at', label: 'Created', width: 110 },
  ];

  const staffColumns: Column<StaffRow>[] = [
    { key: 'staff_id', label: 'Staff ID', width: 120 },
    { key: 'name', label: 'Name' },
    { key: 'role', label: 'Role' },
    { key: 'runtime', label: 'Runtime', width: 100 },
    { key: 'status', label: 'Status', width: 90 },
    { key: 'division_id', label: 'Division', width: 110 },
    { key: 'created_at', label: 'Created', width: 110 },
  ];

  const seatColumns: Column<SeatRow>[] = [
    { key: 'seat_id', label: 'Seat ID', width: 120 },
    { key: 'name', label: 'Label' },
    { key: 'status', label: 'Status', width: 100 },
    { key: 'is_founder', label: 'Assigned', width: 100, render: (value) => value ? 'Founder' : 'Vacant' },
    { key: 'created_at', label: 'Created', width: 110 },
  ];

  // Convert data for DataTable
  const divisionRows: DivisionRow[] = divisions.map(d => ({
    division_id: d.division_id,
    name: d.name,
    description: d.description || '—',
    head_staff_id: d.head_staff_id || '—',
    created_at: formatDate(d.created_at),
  }));

  const staffRows: StaffRow[] = staff.map(a => ({
    staff_id: a.staff_id,
    name: a.name,
    role: a.role,
    runtime: Array.isArray(a.runtime_instances) ? a.runtime_instances.join(', ') : a.runtime_instances || '—',
    status: a.status,
    division_id: a.division_id || '—',
    created_at: formatDate(a.created_at),
  }));

  const seatRows: SeatRow[] = seats.map(s => ({
    seat_id: s.seat_id,
    name: s.name,
    status: s.status,
    is_founder: s.is_founder,
    created_at: formatDate(s.created_at),
  }));

  if (authLoading) {
    return <LoadingState message="Authenticating..." fullHeight />;
  }

  if (!authContext) {
    return null;
  }

  if (loading) {
    return <LoadingState message="Loading organization data..." fullHeight />;
  }

  if (error) {
    return (
      <ErrorState
        title="Failed to Load Organization"
        message={error}
        onRetry={handleRefresh}
        retryLabel="Retry"
      />
    );
  }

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
          <Tab id="org-tab-3" label="Mini-Offices" icon={<GroupOutlined />} aria-controls="org-tabpanel-3" />
        </Tabs>
      </Box>

      {/* Divisions Tab - uses DataTable organism */}
      {value === 0 && (
        <Box>
          {divisions.length === 0 ? (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No divisions found
            </Typography>
          ) : (
            <DataTable
              rows={divisionRows}
              columns={divisionColumns}
              emptyMessage="No divisions found"
              loading={false}
            />
          )}
        </Box>
      )}

      {/* Staff Tab - uses DataTable organism */}
      {value === 1 && (
        <Box>
          {staff.length === 0 ? (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No staff agents found
            </Typography>
          ) : (
            <DataTable
              rows={staffRows}
              columns={staffColumns}
              emptyMessage="No staff agents found"
              loading={false}
            />
          )}
        </Box>
      )}

      {/* Council Seats Tab - uses DataTable organism */}
      {value === 2 && (
        <Box>
          {seats.length === 0 ? (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No council seats found
            </Typography>
          ) : (
            <DataTable
              rows={seatRows}
              columns={seatColumns}
              emptyMessage="No council seats found"
              loading={false}
            />
          )}
        </Box>
      )}

      {/* Mini-Offices Tab - Integrated Division View */}
      {value === 3 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {divisions.length === 0 ? (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No divisions configured
            </Typography>
          ) : (
            <Box sx={{ display: 'grid', gap: 2 }}>
              {divisions.map((division) => {
                const divisionHead = staff.find(s => s.staff_id === division.head_staff_id);
                const divisionStaff = staff.filter(s => s.division_id === division.division_id);

                return (
                  <Box
                    key={division.division_id}
                    sx={{
                      borderLeft: 4,
                      borderColor: divisionHead ? (divisionStaff.some(s => s.role?.includes('Specialist')) ? '#ff9800' : '#1976d2') : '#9e9e9e',
                      bgcolor: 'background.paper',
                      borderRadius: 1,
                      boxShadow: 2,
                    }}
                  >
                    <Box sx={{ p: 3 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>{division.name}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                            {division.division_id}
                          </Typography>
                          {division.description && (
                            <Typography variant="body2" color="text.secondary">
                              {division.description}
                            </Typography>
                          )}
                        </Box>
                        <Chip
                          label={divisionHead ? 'Head: ' + (divisionHead.role || divisionHead.name) : 'No Head'}
                          size="small"
                          variant="outlined"
                          color={divisionHead ? 'primary' : 'default'}
                          sx={{ fontSize: '0.7rem', height: 20 }}
                        />
                      </Box>

                      {/* Division Head Identity */}
                      {divisionHead ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5, mb: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                          <Box sx={{ width: 40, height: 40, borderRadius: '50%', bgcolor: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Typography variant="caption" sx={{ fontWeight: 600, color: 'white', textTransform: 'initial' }}>
                              {divisionHead.name.charAt(0)}
                            </Typography>
                          </Box>
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>{divisionHead.name}</Typography>
                            <Typography variant="caption" color="text.secondary">{divisionHead.role}</Typography>
                          </Box>
                          <Chip
                            label={divisionHead.status === 'active' ? 'Active' : divisionHead.status}
                            size="small"
                            variant={divisionHead.status === 'active' ? 'filled' : 'outlined'}
                            color={divisionHead.status === 'active' ? 'success' : 'default'}
                            sx={{ fontSize: '0.65rem' }}
                          />
                        </Box>
                      ) : (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5, mb: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                          <Typography variant="body2" color="text.secondary">No head assigned</Typography>
                        </Box>
                      )}

                      {/* Staff in this division */}
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                        {divisionStaff.length === 0 ? (
                          <Typography variant="caption" color="text.secondary" sx={{ p: 1 }}>
                            No staff assigned
                          </Typography>
                        ) : (
                          divisionStaff.map((member) => (
                            <Tooltip key={member.staff_id} title={`${member.name} • ${member.role} • ${member.status}`}>
                              <Chip
                                label={member.role || member.name}
                                size="small"
                                variant="outlined"
                                color={member.status === 'active' ? 'success' : 'default'}
                                sx={{
                                  fontSize: '0.7rem',
                                  height: 22,
                                }}
                              />
                            </Tooltip>
                          ))
                        )}
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          )}
        </Box>
      )}

      {/* View Details Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => { setViewDialogOpen(false); setSelectedDivision(null); setSelectedStaff(null); setSelectedSeat(null); }}
        maxWidth="md"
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
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ p: 3 }}>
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
                </Box>

                <Box sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom>Staff Members ({staff.filter(s => s.division_id === selectedDivision.division_id).length})</Typography>
                  {staff.filter(s => s.division_id === selectedDivision.division_id).length === 0 ? (
                    <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                      No staff assigned to this division
                    </Typography>
                  ) : (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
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
                </Box>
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
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ p: 3 }}>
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
                </Box>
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
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ p: 3 }}>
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
                </Box>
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