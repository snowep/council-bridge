import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Button,
  Chip,
  Link,
  Skeleton,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Snackbar,
  FormHelperText,
  Tabs,
  Tab,
  Paper,
  LinearProgress,
} from '@mui/material';
import {
  RefreshOutlined,
  Add,
  People,
  Business,
  Gavel,
  Assignment,
  TrendingUp,
  Visibility,
  Info,
  ChatOutlined,
  PlayArrow,
  DashboardOutlined,
  History,
  PendingActions,
  MeetingRoom,
  Schedule,
  Speed,
} from '@mui/icons-material';
import { apiClient, getErrorMessage } from '@shared/api/client';
import { useNavigate } from 'react-router-dom';
import type { Division, StaffAgent, ApprovalRequest, ExecutionRequest, ApprovalResponse, ExecutionListResponse, Meeting, MeetingPhase } from '@shared/types/api';
import StatCard from '../components/StatCard';

interface ActivityItem {
  id: string;
  title: string;
  time: string;
  type: 'deliverable' | 'task' | 'staff' | 'meeting' | 'execution' | 'approval' | 'message';
  href?: string;
  metadata?: Record<string, string>;
}

const ACTIVITY_TYPE_CONFIG: Record<ActivityItem['type'], { icon: React.ReactNode; label: string; color: string }> = {
  deliverable: { icon: <Assignment fontSize="small" color="primary" />, label: 'Deliverable', color: 'primary' },
  task: { icon: <TrendingUp fontSize="small" color="secondary" />, label: 'Task', color: 'secondary' },
  staff: { icon: <People fontSize="small" color="success" />, label: 'Staff', color: 'success' },
  meeting: { icon: <Gavel fontSize="small" color="warning" />, label: 'Meeting', color: 'warning' },
  execution: { icon: <Visibility fontSize="small" color="info" />, label: 'Execution', color: 'info' },
  approval: { icon: <Business fontSize="small" color="error" />, label: 'Approval', color: 'error' },
  message: { icon: <ChatOutlined fontSize="small" color="primary" />, label: 'Message', color: 'primary' },
};

interface DivisionForm {
  name: string;
  description: string;
}

interface StaffForm {
  name: string;
  role: string;
  division_id: string;
}

interface TaskForm {
  title: string;
  description: string;
  assigned_to_type: 'division' | 'staff';
  assigned_to_id: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

interface QuickActionGroup {
  label: string;
  actions: QuickAction[];
}

interface QuickAction {
  label: string;
  icon: React.ReactNode;
  color: 'primary' | 'secondary' | 'warning' | 'error' | 'info' | 'success';
  href?: string;
  onClick?: () => void;
  shortcut?: string;
}

export default function DashboardPage() {
  const navigate = useNavigate();

  // Quick Actions - grouped for better cognitive load
  const quickActionGroups: QuickActionGroup[] = [
    {
      label: 'Create',
      actions: [
        { label: 'New Task', icon: <Add fontSize="small" />, color: 'info', href: '/tasks?create', shortcut: '⌘N' },
        { label: 'Create Division', icon: <Business fontSize="small" />, color: 'primary', onClick: () => setCreateDivisionDialogOpen(true), shortcut: '⌘C' },
      ],
    },
    {
      label: 'People',
      actions: [
        { label: 'Invite Staff', icon: <People fontSize="small" />, color: 'secondary', onClick: () => setInviteStaffDialogOpen(true), shortcut: '⌘I' },
      ],
    },
    {
      label: 'Review',
      actions: [
        { label: 'Review Approvals', icon: <Gavel fontSize="small" />, color: 'warning', href: '/approvals', shortcut: '⌘A' },
        { label: 'Executions', icon: <PlayArrow fontSize="small" />, color: 'info', href: '/executions', shortcut: '⌘E' },
      ],
    },
  ];

  // States for paginated items
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [staff, setStaff] = useState<StaffAgent[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [executions, setExecutions] = useState<ExecutionRequest[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  // States for aggregate counts (total items, not just current page)
  const [totalApprovals, setTotalApprovals] = useState<number>(0);
  const [totalExecutions, setTotalExecutions] = useState<number>(0);
  const [totalActivity, setTotalActivity] = useState<number>(0);
  // P3-01: Pending counts from server-side aggregates
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState<number>(0);
  const [pendingExecutionsCount, setPendingExecutionsCount] = useState<number>(0);

  const [loading, setLoading] = useState<Record<string, boolean>>({
    divisions: true,
    staff: true,
    approvals: true,
    executions: true,
    activity: true,
    pendingCounts: true,
    meetings: true,
  });
  const [errors, setErrors] = useState<Record<string, string | null>>({
    divisions: null,
    staff: null,
    approvals: null,
    executions: null,
    activity: null,
    pendingCounts: null,
    meetings: null,
  });
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  // Snackbar state
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success');

  // Tab state for progressive disclosure
  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'actions' | 'council'>('overview');

  // Dialog states
  const [createDivisionDialogOpen, setCreateDivisionDialogOpen] = useState(false);
  const [inviteStaffDialogOpen, setInviteStaffDialogOpen] = useState(false);
  const [createTaskDialogOpen, setCreateTaskDialogOpen] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(false);

  // Meeting state for live council view
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [meetingPhases, setMeetingPhases] = useState<Record<string, MeetingPhase[]>>({});

  // Form states
  const [divisionForm, setDivisionForm] = useState<DivisionForm>({ name: '', description: '' });
  const [staffForm, setStaffForm] = useState<StaffForm>({ name: '', role: '', division_id: '' });
  const [taskForm, setTaskForm] = useState<TaskForm>({
    title: '',
    description: '',
    assigned_to_type: 'division',
    assigned_to_id: '',
    priority: 'medium',
  });

  const fetchSection = useCallback(async (section: keyof typeof loading) => {
    setLoading(prev => ({ ...prev, [section]: true }));
    setErrors(prev => ({ ...prev, [section]: null }));

    try {
      switch (section) {
        case 'divisions': {
          const res = await apiClient.get<{ divisions: Division[] }>('/api/divisions');
          setDivisions(Array.isArray(res?.divisions) ? res.divisions : []);
          break;
        }
        case 'staff': {
          const res = await apiClient.get<{ staff: StaffAgent[] }>('/api/staff');
          setStaff(Array.isArray(res?.staff) ? res.staff : []);
          break;
        }
        case 'approvals': {
          const res = await apiClient.get<ApprovalResponse>('/api/approvals');
          setApprovals(Array.isArray(res?.approvals) ? res.approvals : []);
          setTotalApprovals(res?.total_count ?? 0);
          break;
        }
        case 'executions': {
          const res = await apiClient.get<ExecutionListResponse>('/api/executions');
          setExecutions(Array.isArray(res?.executions) ? res.executions : []);
          setTotalExecutions(res?.total_count ?? 0);
          break;
        }
        case 'activity': {
          const res = await apiClient.get<{ activity: ActivityItem[]; total_count: number }>('/api/activity');
          setActivity(Array.isArray(res?.activity) ? res.activity : []);
          setTotalActivity(res?.total_count ?? 0);
          break;
        }
        case 'pendingCounts': {
          // P3-01: Fetch authorized pending counts from server-side aggregates
          const res = await apiClient.get<{ pending_count: number }>('/api/approvals/pending-count');
          const execRes = await apiClient.get<{ pending_count: number }>('/api/executions/pending-count');
          setPendingApprovalsCount(res?.pending_count ?? 0);
          setPendingExecutionsCount(execRes?.pending_count ?? 0);
          break;
        }
        case 'meetings': {
          const res = await apiClient.get<{ meetings: Meeting[] }>('/api/meetings');
          setMeetings(Array.isArray(res?.meetings) ? res.meetings : []);
          break;
        }
      }
    } catch (err: any) {
      setErrors(prev => ({ ...prev, [section]: getErrorMessage(err, `Failed to fetch ${section}`) }));
      console.error(`Dashboard fetch error (${section}):`, err);
    } finally {
      setLoading(prev => ({ ...prev, [section]: false }));
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    await Promise.all([
      fetchSection('divisions'),
      fetchSection('staff'),
      fetchSection('approvals'),
      fetchSection('executions'),
      fetchSection('activity'),
      fetchSection('pendingCounts'),
      fetchSection('meetings'),
    ]);
    setLastRefreshed(new Date());
  }, [fetchSection]);

  // Fetch phases for in-progress meetings
  useEffect(() => {
    const inProgressMeetings = meetings.filter(m => m.status === 'in_progress');
    inProgressMeetings.forEach(async (meeting) => {
      try {
        const res = await apiClient.get<{ phases: MeetingPhase[] }>(`/api/meetings/${meeting.meeting_id}/phases`);
        setMeetingPhases(prev => ({
          ...prev,
          [meeting.meeting_id]: Array.isArray(res?.phases) ? res.phases : [],
        }));
      } catch (err) {
        console.error(`Failed to fetch phases for meeting ${meeting.meeting_id}:`, err);
      }
    });
  }, [meetings]);

  const handleRetry = (section: keyof typeof loading) => {
    fetchSection(section);
  };

  const showSnackbar = (message: string, severity: 'success' | 'error' = 'success') => {
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setSnackbarOpen(true);
  };

  // Create Division handler
  const handleCreateDivision = async () => {
    if (!divisionForm.name.trim()) {
      showSnackbar('Division name is required', 'error');
      return;
    }

    setSubmittingAction(true);
    try {
      await apiClient.post('/api/divisions', {
        name: divisionForm.name,
        description: divisionForm.description,
      });
      showSnackbar('Division created successfully');
      setCreateDivisionDialogOpen(false);
      setDivisionForm({ name: '', description: '' });
      fetchSection('divisions');
    } catch (err: any) {
      console.error('Failed to create division:', err);
      showSnackbar(getErrorMessage(err, 'Failed to create division'), 'error');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Invite Staff handler
  const handleInviteStaff = async () => {
    if (!staffForm.name.trim() || !staffForm.role.trim() || !staffForm.division_id) {
      showSnackbar('Name, role, and division are required', 'error');
      return;
    }

    setSubmittingAction(true);
    try {
      await apiClient.post('/api/staff', {
        name: staffForm.name,
        role: staffForm.role,
        division_id: staffForm.division_id,
        status: 'pending',
        runtime_instances: [],
        permissions: [],
      });
      showSnackbar('Staff record created successfully');
      setInviteStaffDialogOpen(false);
      setStaffForm({ name: '', role: '', division_id: '' });
      fetchSection('staff');
    } catch (err: any) {
      console.error('Failed to invite staff:', err);
      showSnackbar(getErrorMessage(err, 'Failed to invite staff'), 'error');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Create Task handler
  const handleCreateTask = async () => {
    if (!taskForm.title.trim() || !taskForm.assigned_to_id) {
      showSnackbar('Title and assignment are required', 'error');
      return;
    }

    setSubmittingAction(true);
    try {
      await apiClient.post('/api/tasks', {
        title: taskForm.title,
        description: taskForm.description,
        assigned_to_type: taskForm.assigned_to_type,
        assigned_to_id: taskForm.assigned_to_id,
        created_by_type: 'founder',
        created_by_id: 'founder',
        status: 'pending',
        priority: taskForm.priority,
      });
      showSnackbar('Task created successfully');
      setCreateTaskDialogOpen(false);
      setTaskForm({
        title: '',
        description: '',
        assigned_to_type: 'division',
        assigned_to_id: '',
        priority: 'medium',
      });
      navigate('/tasks');
    } catch (err: any) {
      console.error('Failed to create task:', err);
      showSnackbar(getErrorMessage(err, 'Failed to create task'), 'error');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Get division options for select
  const divisionOptions = divisions;
  const staffOptions = staff.filter(s => s.status === 'active' || s.status === 'pending');

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Keyboard shortcuts for power users
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only trigger when not typing in input/textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      const isMeta = e.metaKey || e.ctrlKey;
      if (!isMeta) return;

      switch (e.key.toLowerCase()) {
        case 'n':
          e.preventDefault();
          setCreateTaskDialogOpen(true);
          break;
        case 'c':
          e.preventDefault();
          setCreateDivisionDialogOpen(true);
          break;
        case 'r':
          e.preventDefault();
          if (!Object.values(loading).some(v => v)) {
            fetchDashboardData();
          }
          break;
        case 'i':
          e.preventDefault();
          setInviteStaffDialogOpen(true);
          break;
        case 'k':
          e.preventDefault();
          // Focus search would go here if we had one
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fetchDashboardData, loading]);

  const activeDivisions = divisions.filter(d => d.head_staff_id).length;
  const totalDivisions = divisions.length;
  const activeStaff = staff.filter(s => s.status === 'active').length;
  const totalStaff = staff.length;

  type MuiColor = 'primary' | 'secondary' | 'warning' | 'error' | 'info' | 'success';

  const stats: Array<{
    label: string;
    value: number;
    secondary: string;
    icon: React.ReactNode;
    color: MuiColor;
    loading: boolean;
    error: string | null;
    onClick: () => void;
    emptyAction: { label: string; onClick: () => void } | null;
    retryKey: keyof typeof loading;
  }> = [
    {
      label: 'Active Divisions',
      value: activeDivisions,
      secondary: `${totalDivisions} total`,
      icon: <Business fontSize="large" />,
      color: 'primary',
      loading: loading.divisions,
      error: errors.divisions,
      onClick: () => navigate('/organization'),
      emptyAction: totalDivisions === 0 ? { label: 'Create Division', onClick: () => setCreateDivisionDialogOpen(true) } : null,
      retryKey: 'divisions',
    },
    {
      label: 'Staff Agents',
      value: activeStaff,
      secondary: `${totalStaff} total`,
      icon: <People fontSize="large" />,
      color: 'secondary',
      loading: loading.staff,
      error: errors.staff,
      onClick: () => navigate('/organization?tab=staff'),
      emptyAction: totalStaff === 0 ? { label: 'Invite Staff', onClick: () => setInviteStaffDialogOpen(true) } : null,
      retryKey: 'staff',
    },
    {
      label: 'Pending Approvals',
      value: pendingApprovalsCount,
      secondary: `${totalApprovals} total`,
      icon: <Gavel fontSize="large" />,
      color: 'warning',
      loading: loading.pendingCounts,
      error: errors.pendingCounts,
      onClick: () => navigate('/approvals'),
      emptyAction: totalApprovals === 0 && totalStaff > 0 ? { label: 'No pending approvals', onClick: () => {} } : null,
      retryKey: 'pendingCounts',
    },
    {
      label: 'Execution Requests',
      value: pendingExecutionsCount,
      secondary: `${totalExecutions} total`,
      icon: <PlayArrow fontSize="large" />,
      color: 'info',
      loading: loading.pendingCounts,
      error: errors.pendingCounts,
      onClick: () => navigate('/executions'),
      emptyAction: totalExecutions === 0 ? { label: 'View Executions', onClick: () => navigate('/executions') } : null,
      retryKey: 'pendingCounts',
    },
  ];

  const isFullyLoaded = Object.values(loading).every(v => !v);
  const hasAnyError = Object.values(errors).some(e => e !== null);

  if (!isFullyLoaded && divisions.length === 0 && staff.length === 0 && approvals.length === 0 && executions.length === 0 && activity.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: { xs: 2, sm: 3, md: 4 } }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 0.5 }}>
            Organization Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {lastRefreshed
              ? `Last updated ${lastRefreshed.toLocaleTimeString()}`
              : 'Real-time overview of your organization'
            }
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshOutlined />}
          onClick={fetchDashboardData}
          size="small"
          disabled={Object.values(loading).some(v => v)}
        >
          Refresh
        </Button>
      </Box>

      {hasAnyError && (
        <Alert severity="warning" sx={{ mb: 3 }} action={
          <Button size="small" onClick={fetchDashboardData} startIcon={<RefreshOutlined />}>
            Retry Failed
          </Button>
        }>
          Some sections failed to load. Data shown may be incomplete.
        </Alert>
      )}

      {/* Key Metrics - Always visible */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 3, mb: 4 }}>
        {stats.map((stat, index) => (
          <StatCard key={index} stat={stat} onRetry={() => handleRetry(stat.retryKey)} />
        ))}
      </Box>

      {/* Progressive Disclosure Tabs */}
      <Paper elevation={1} sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v as typeof activeTab)}
          variant="fullWidth"
          aria-label="Dashboard sections"
          sx={{ borderBottom: 1, borderColor: 'divider', minHeight: 48 }}
        >
          <Tab
            label="Overview"
            icon={<DashboardOutlined fontSize="small" />}
            value="overview"
            sx={{ textTransform: 'none', minWidth: 120 }}
          />
          <Tab
            label="Activity"
            icon={<History fontSize="small" />}
            value="activity"
            sx={{ textTransform: 'none', minWidth: 120 }}
          />
          <Tab
            label="Actions"
            icon={<PendingActions fontSize="small" />}
            value="actions"
            sx={{ textTransform: 'none', minWidth: 120 }}
          />
          <Tab
            label="Council"
            icon={<MeetingRoom fontSize="small" />}
            value="council"
            sx={{ textTransform: 'none', minWidth: 120 }}
          />
        </Tabs>
        <Box sx={{ p: 3 }}>
          {activeTab === 'overview' && (
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 3, '@media (min-width: 1024px)': { gridTemplateColumns: '2fr 1fr' } }}>
              {/* Recent Activity - Summary */}
              <Card elevation={1}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      Recent Activity{totalActivity > 0 ? ` (${totalActivity} total)` : ''}
                    </Typography>
                    <Button size="small" variant="outlined" onClick={() => setActiveTab('activity')}>
                      View All
                    </Button>
                  </Box>
                  <Box sx={{ display: 'grid', gap: 1 }}>
                    {loading.activity ? (
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {[1, 2, 3].map(i => (
                          <Skeleton key={i} variant="rectangular" height={56} width="100%" />
                        ))}
                      </Box>
                    ) : activity.length > 0 ? (
                      <List dense sx={{ p: 0 }}>
                        {activity.slice(0, 5).map((item, idx) => {
                          const config = ACTIVITY_TYPE_CONFIG[item.type];
                          return (
                            <ListItem
                              key={item.id || idx}
                              disablePadding
                              sx={{
                                borderBottom: idx < 4 ? '1px solid' : 'none',
                                borderColor: 'divider',
                                '&:last-child': { borderBottom: 'none' },
                              }}
                            >
                              <ListItemButton
                                onClick={() => item.href && navigate(item.href)}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (item.href) navigate(item.href); }}}
                                aria-label={item.href ? item.title : undefined}
                                sx={{
                                  px: 1,
                                  py: 1,
                                  cursor: item.href ? 'pointer' : 'default',
                                }}
                              >
                                <ListItemIcon sx={{ minWidth: 40, color: config.color, flexShrink: 0 }}>
                                  {config.icon}
                                </ListItemIcon>
                                <Box sx={{ flex: 1 }}>
                                  <Typography variant="body2" component="span">{item.title}</Typography>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Tooltip title={config.label} arrow>
                                      <Chip
                                        label={config.label}
                                        size="small"
                                        variant="outlined"
                                        color={config.color as any}
                                        sx={{
                                          fontSize: '0.75rem',
                                          height: 20,
                                          '& .MuiChip-label': { fontWeight: 600 },
                                        }}
                                        icon={
                                          <Box
                                            sx={{
                                              width: 6,
                                              height: 6,
                                              borderRadius: '50%',
                                              bgcolor: config.color,
                                            }}
                                          />
                                        }
                                      />
                                    </Tooltip>
                                    <Typography variant="caption" color="text.secondary">{item.time}</Typography>
                                  </Box>
                                </Box>
                              </ListItemButton>
                            </ListItem>
                          );
                        })}
                      </List>
                    ) : (
                      <Box sx={{ py: 3, textAlign: 'center' }}>
                        <Info fontSize="large" sx={{ mb: 1, color: 'text.secondary' }} />
                        <Typography variant="body2" color="text.secondary" gutterBottom>No recent activity</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2, maxWidth: 280, mx: 'auto' }}>
                          Activity appears here when tasks, approvals, meetings, and executions happen.
                        </Typography>
                        <Button variant="outlined" size="small" startIcon={<Add />} onClick={() => navigate('/tasks?create')}>
                          Create your first task
                        </Button>
                      </Box>
                    )}
                  </Box>
                </CardContent>
              </Card>

              {/* Quick Actions - Condensed */}
              <Card elevation={1} sx={{ height: 'fit-content' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>Quick Actions</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {quickActionGroups.map((group, groupIdx) => (
                      <Box key={groupIdx} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5, mb: 0.5, fontWeight: 600 }}>
                          {group.label}
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {group.actions.map((action, actionIdx) => (
                            <Tooltip key={`${groupIdx}-${actionIdx}`} title={action.shortcut ? `${action.shortcut}` : (action.onClick ? undefined : (action.href ? 'Navigate' : ''))}>
                              <Button
                                variant="outlined"
                                startIcon={action.icon}
                                onClick={action.onClick || (() => action.href && navigate(action.href))}
                                fullWidth
                                sx={{
                                  justifyContent: 'space-between',
                                  textTransform: 'none',
                                  py: 1,
                                }}
                              >
                                <Box>{action.label}</Box>
                                {action.shortcut && (
                                  <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace', fontSize: '0.7rem', opacity: 0.7 }}>
                                    {action.shortcut}
                                  </Typography>
                                )}
                              </Button>
                            </Tooltip>
                          ))}
                        </Box>
                      </Box>
                    ))}
                  </Box>
                  <Divider sx={{ my: 2 }} />
                  <Link href="/organization" underline="hover" variant="caption">
                    Need more? Visit Organization page
                  </Link>
                </CardContent>
              </Card>
            </Box>
          )}

          {activeTab === 'activity' && (
            <Card elevation={1}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                  Recent Activity{totalActivity > 0 ? ` (${totalActivity} total)` : ''}
                </Typography>
                <Box sx={{ display: 'grid', gap: 1 }}>
                  {loading.activity ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      {[1, 2, 3, 4, 5].map(i => (
                        <Skeleton key={i} variant="rectangular" height={56} width="100%" />
                      ))}
                    </Box>
                  ) : activity.length > 0 ? (
                    <List dense sx={{ p: 0 }}>
                      {activity.slice(0, 20).map((item, idx) => {
                        const config = ACTIVITY_TYPE_CONFIG[item.type];
                        return (
                          <ListItem
                            key={item.id || idx}
                            disablePadding
                            sx={{
                              borderBottom: idx < 19 ? '1px solid' : 'none',
                              borderColor: 'divider',
                              '&:last-child': { borderBottom: 'none' },
                            }}
                          >
                            <ListItemButton
                              onClick={() => item.href && navigate(item.href)}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (item.href) navigate(item.href); }}}
                              aria-label={item.href ? item.title : undefined}
                              sx={{
                                px: 1,
                                py: 1,
                                cursor: item.href ? 'pointer' : 'default',
                              }}
                            >
                              <ListItemIcon sx={{ minWidth: 40, color: config.color, flexShrink: 0 }}>
                                {config.icon}
                              </ListItemIcon>
                              <Box sx={{ flex: 1 }}>
                                <Typography variant="body2" component="span">{item.title}</Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <Tooltip title={config.label} arrow>
                                    <Chip
                                      label={config.label}
                                      size="small"
                                      variant="outlined"
                                      color={config.color as any}
                                      sx={{
                                        fontSize: '0.75rem',
                                        height: 20,
                                        '& .MuiChip-label': { fontWeight: 600 },
                                      }}
                                      icon={
                                        <Box
                                          sx={{
                                            width: 6,
                                            height: 6,
                                            borderRadius: '50%',
                                            bgcolor: config.color,
                                          }}
                                        />
                                      }
                                    />
                                  </Tooltip>
                                  <Typography variant="caption" color="text.secondary">{item.time}</Typography>
                                </Box>
                              </Box>
                            </ListItemButton>
                          </ListItem>
                        );
                      })}
                    </List>
                  ) : (
                    <Box sx={{ py: 4, textAlign: 'center' }}>
                      <Info fontSize="large" sx={{ mb: 1, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary" gutterBottom>No recent activity</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2, maxWidth: 280, mx: 'auto' }}>
                        Activity appears here when tasks, approvals, meetings, and executions happen across your organization.
                      </Typography>
                      <Button variant="outlined" size="small" startIcon={<Add />} onClick={() => navigate('/tasks?create')}>
                        Create your first task
                      </Button>
                    </Box>
                  )}
                </Box>
              </CardContent>
            </Card>
          )}

          {activeTab === 'actions' && (
            <Card elevation={1}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Quick Actions</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 2 }}>
                  {quickActionGroups.map((group) => (
                    <Paper key={group.label} elevation={0} variant="outlined" sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                      <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>
                        {group.label}
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {group.actions.map((action, actionIdx) => (
                          <Button
                            key={`${group.label}-${actionIdx}`}
                            variant="outlined"
                            startIcon={action.icon}
                            onClick={action.onClick || (() => action.href && navigate(action.href))}
                            fullWidth
                            sx={{
                              justifyContent: 'space-between',
                              textTransform: 'none',
                              py: 1.25,
                            }}
                          >
                            <Box>{action.label}</Box>
                            {action.shortcut && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace', fontSize: '0.7rem', opacity: 0.7 }}>
                                {action.shortcut}
                              </Typography>
                            )}
                          </Button>
                        ))}
                      </Box>
                    </Paper>
                  ))}
                </Box>
                <Divider sx={{ my: 3 }} />
                <Link href="/organization" underline="hover" variant="caption">
                  Need more? Visit Organization page for full management
                </Link>
              </CardContent>
            </Card>
          )}

          {activeTab === 'council' && (
            <Card elevation={1}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>Live Council Meetings</Typography>
                  <Button size="small" variant="outlined" startIcon={<Add />} onClick={() => navigate('/meetings?create')}>
                    New Meeting
                  </Button>
                </Box>
                {loading.meetings ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {[1, 2, 3].map(i => (
                      <Skeleton key={i} variant="rectangular" height={72} width="100%" />
                    ))}
                  </Box>
                ) : meetings.length > 0 ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {meetings.map((meeting) => {
                      const inProgressPhases = meetingPhases[meeting.meeting_id]?.filter(p => p.status === 'in_progress') || [];
                      const currentPhase = inProgressPhases[0];
                      const completedPhases = meetingPhases[meeting.meeting_id]?.filter(p => p.status === 'completed').length || 0;
                      const totalPhases = meetingPhases[meeting.meeting_id]?.length || 0;

                      return (
                        <Paper key={meeting.meeting_id} elevation={0} variant="outlined" sx={{ p: 2 }}>
                          <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                            <Box sx={{ flex: '0 0 56px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <MeetingRoom sx={{ fontSize: 32, color: meeting.status === 'in_progress' ? 'primary.main' : 'text.secondary' }} />
                            </Box>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                                <Box>
                                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                    {meeting.title}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    #{meeting.number} • {meeting.meeting_id.slice(0, 8)}
                                  </Typography>
                                </Box>
                                <Chip
                                  label={meeting.status}
                                  size="small"
                                  color={
                                    meeting.status === 'in_progress' ? 'primary' :
                                    meeting.status === 'completed' ? 'success' :
                                    meeting.status === 'scheduled' ? 'info' : 'default'
                                  }
                                  variant="outlined"
                                />
                              </Box>
                              {meeting.agenda && (
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                  {meeting.agenda}
                                </Typography>
                              )}
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                                {meeting.status === 'in_progress' && currentPhase && (
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Speed sx={{ fontSize: 18, color: 'primary.main' }} />
                                    <Box>
                                      <Typography variant="caption" color="text.secondary">Current Phase</Typography>
                                      <Typography variant="body2" sx={{ fontWeight: 500, textTransform: 'capitalize' }}>
                                        {currentPhase.phase.replace(/_/g, ' ')}
                                      </Typography>
                                    </Box>
                                  </Box>
                                )}
                                {totalPhases > 0 && (
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Schedule sx={{ fontSize: 18, color: 'text.secondary' }} />
                                    <Typography variant="caption" color="text.secondary">
                                      {completedPhases}/{totalPhases} phases complete
                                    </Typography>
                                  </Box>
                                )}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <Tooltip title={`Created ${new Date(meeting.created_at).toLocaleString()}`}>
                                    <Schedule sx={{ fontSize: 18, color: 'text.secondary' }} />
                                  </Tooltip>
                                  <Typography variant="caption" color="text.secondary">
                                    {new Date(meeting.created_at).toLocaleDateString()}
                                  </Typography>
                                </Box>
                              </Box>
                            </Box>
                            <Box sx={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'flex-end' }}>
                              {meeting.status === 'in_progress' && (
                                <Button variant="contained" startIcon={<Visibility />} onClick={() => navigate(`/meetings/${meeting.meeting_id}`)}>
                                  Join Meeting
                                </Button>
                              )}
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={() => navigate(`/meetings/${meeting.meeting_id}`)}
                              >
                                View Details
                              </Button>
                            </Box>
                          </Box>
                          {currentPhase && (
                            <LinearProgress
                              variant="determinate"
                              value={(completedPhases / totalPhases) * 100}
                              sx={{ mt: 2, height: 4, borderRadius: 2 }}
                              color="primary"
                            />
                          )}
                        </Paper>
                      );
                    })}
                  </Box>
                ) : (
                  <Box sx={{ py: 6, textAlign: 'center' }}>
                    <MeetingRoom sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                    <Typography variant="h6" color="text.secondary" gutterBottom>No meetings yet</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ display: 'block', mb: 3, maxWidth: 320, mx: 'auto' }}>
                      Schedule a council meeting to start structured deliberation with your agents.
                    </Typography>
                    <Button variant="contained" startIcon={<Add />} size="large" onClick={() => navigate('/meetings?create')}>
                      Create First Meeting
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          )}
        </Box>
      </Paper>

      {/* Create Division Dialog */}
      <Dialog open={createDivisionDialogOpen} onClose={() => setCreateDivisionDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Division</DialogTitle>
        <form onSubmit={(e) => { e.preventDefault(); handleCreateDivision(); }}>
          <DialogContent dividers>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <TextField
                fullWidth
                label="Division Name"
                value={divisionForm.name}
                onChange={(e) => setDivisionForm(prev => ({ ...prev, name: e.target.value }))}
                required
                placeholder="Enter division name"
              />
              <TextField
                fullWidth
                label="Description"
                value={divisionForm.description}
                onChange={(e) => setDivisionForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter division description"
                multiline
                rows={3}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ pr: 2 }}>
            <Button onClick={() => setCreateDivisionDialogOpen(false)} disabled={submittingAction}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={submittingAction}>
              {submittingAction ? 'Creating...' : 'Create Division'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Invite Staff Dialog */}
      <Dialog open={inviteStaffDialogOpen} onClose={() => setInviteStaffDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Invite Staff</DialogTitle>
        <form onSubmit={(e) => { e.preventDefault(); handleInviteStaff(); }}>
          <DialogContent dividers>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <TextField
                fullWidth
                label="Staff Name"
                value={staffForm.name}
                onChange={(e) => setStaffForm(prev => ({ ...prev, name: e.target.value }))}
                required
                placeholder="Enter staff member name"
              />
              <TextField
                fullWidth
                label="Role"
                value={staffForm.role}
                onChange={(e) => setStaffForm(prev => ({ ...prev, role: e.target.value }))}
                required
                placeholder="Enter role/position"
              />
              <FormControl fullWidth error={divisionOptions.length === 0}>
                <InputLabel id="invite-division-label">Division</InputLabel>
                <Select
                  labelId="invite-division-label"
                  value={staffForm.division_id}
                  label="Division"
                  onChange={(e) => setStaffForm(prev => ({ ...prev, division_id: e.target.value as string }))}
                  required
                >
                  {divisionOptions.map((d) => (
                    <MenuItem key={d.division_id} value={d.division_id}>
                      {d.name}
                    </MenuItem>
                  ))}
                  {divisionOptions.length === 0 && (
                    <MenuItem value="" disabled>No divisions available</MenuItem>
                  )}
                </Select>
                {divisionOptions.length === 0 && <FormHelperText>Create a division first</FormHelperText>}
              </FormControl>
            </Box>
          </DialogContent>
          <DialogActions sx={{ pr: 2 }}>
            <Button onClick={() => setInviteStaffDialogOpen(false)} disabled={submittingAction}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={submittingAction}>
              {submittingAction ? 'Inviting...' : 'Invite Staff'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* New Task Dialog */}
      <Dialog open={createTaskDialogOpen} onClose={() => setCreateTaskDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>New Task</DialogTitle>
        <form onSubmit={(e) => { e.preventDefault(); handleCreateTask(); }}>
          <DialogContent dividers>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <TextField
                fullWidth
                label="Task Title"
                value={taskForm.title}
                onChange={(e) => setTaskForm(prev => ({ ...prev, title: e.target.value }))}
                required
                placeholder="Enter task title"
              />
              <TextField
                fullWidth
                label="Description"
                value={taskForm.description}
                onChange={(e) => setTaskForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter task description"
                multiline
                rows={3}
              />
              <Box sx={{ display: 'flex', gap: 2 }}>
                <FormControl fullWidth>
                  <InputLabel id="task-type-label">Assign To</InputLabel>
                  <Select
                    labelId="task-type-label"
                    value={taskForm.assigned_to_type}
                    label="Assign To"
                    onChange={(e) => setTaskForm(prev => ({
                      ...prev,
                      assigned_to_type: e.target.value as 'division' | 'staff',
                      assigned_to_id: '',
                    }))}
                  >
                    <MenuItem value="division">Division</MenuItem>
                    <MenuItem value="staff">Staff Agent</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <InputLabel id="task-assignee-label">Assignee</InputLabel>
                  <Select
                    labelId="task-assignee-label"
                    value={taskForm.assigned_to_id}
                    label="Assignee"
                    onChange={(e) => setTaskForm(prev => ({ ...prev, assigned_to_id: e.target.value as string }))}
                    required
                    disabled={!taskForm.assigned_to_type}
                  >
                    {taskForm.assigned_to_type === 'division' ? (
                      divisionOptions.map((d) => (
                        <MenuItem key={d.division_id} value={d.division_id}>
                          {d.name}
                        </MenuItem>
                      ))
                    ) : (
                      staffOptions.map((s) => (
                        <MenuItem key={s.staff_id} value={s.staff_id}>
                          {s.name} ({s.role})
                        </MenuItem>
                      ))
                    )}
                  </Select>
                </FormControl>
              </Box>
              <FormControl fullWidth>
                <InputLabel id="task-priority-label">Priority</InputLabel>
                <Select
                  labelId="task-priority-label"
                  value={taskForm.priority}
                  label="Priority"
                  onChange={(e) => setTaskForm(prev => ({ ...prev, priority: e.target.value as 'low' | 'medium' | 'high' | 'critical' }))}
                >
                  <MenuItem value="low">Low</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="high">High</MenuItem>
                  <MenuItem value="critical">Critical</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </DialogContent>
          <DialogActions sx={{ pr: 2 }}>
            <Button onClick={() => setCreateTaskDialogOpen(false)} disabled={submittingAction}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={submittingAction}>
              {submittingAction ? 'Creating...' : 'Create Task'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        aria-live="polite"
      >
        <Alert severity={snackbarSeverity} sx={{ width: '100%' }} onClose={() => setSnackbarOpen(false)}>
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
}

