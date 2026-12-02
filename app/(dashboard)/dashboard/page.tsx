'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Box,
  Typography,
  Alert,
  CircularProgress,
  IconButton,
  Tooltip,
  Card,
  CardContent,
  Chip,
  Avatar,
  Button,
  useMediaQuery,
  useTheme,
  Snackbar,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  Settings as SettingsIcon,
  TrendingUp as TrendingUpIcon,
  People as PeopleIcon,
  Gavel as GavelIcon,
  Mail as MailIcon,
  Assignment as AssignmentIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Download as DownloadIcon,
  Person as PersonIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/app-providers';
import { apiGet, getErrorMessage } from '@/lib/api-client';
import { DashboardTemplate } from '@/components/templates/dashboard';
import { ThroughputChart, DataPoint } from '@/components/organisms/dashboard/ThroughputChart';

type StatKey = 'activeAgents' | 'totalTasks' | 'pendingApprovals' | 'unreadMessages';

interface StatTileData {
  key: StatKey;
  label: string;
  value: number;
  change?: { value: number; period: string };
  status: 'nominal' | 'warning' | 'critical';
  icon: React.ReactNode;
  route: string;
  color: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
}

interface StatTileProps {
  stat: StatTileData;
  onClick: () => void;
  isPinned: boolean;
  onPinToggle: (key: StatKey) => void;
}

function StatTile({ stat, onClick, isPinned, onPinToggle }: StatTileProps) {
  const theme = useTheme();
  const statusColors = {
    nominal: theme.palette.success.main,
    warning: theme.palette.warning.main,
    critical: theme.palette.error.main,
  };

  return (
    <Card
      elevation={0}
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        cursor: 'pointer',
        transition: 'box-shadow 0.2s ease, transform 0.1s ease',
        '&:hover': {
          boxShadow: 3,
          transform: 'translateY(-2px)',
        },
        '&:active': {
          transform: 'translateY(0)',
        },
      }}
      onClick={onClick}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Avatar
              sx={{
                width: 40,
                height: 40,
                bgcolor: `${stat.color}.light`,
                color: `${stat.color}.main`,
              }}
            >
              {stat.icon}
            </Avatar>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                {stat.label}
              </Typography>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  lineHeight: 1.2,
                  mt: 0.5,
                }}
              >
                {stat.value.toLocaleString()}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Chip
              size="small"
              label={
                stat.status === 'nominal' ? 'Nominal' :
                stat.status === 'warning' ? 'Warning' : 'Critical'
              }
              color={stat.status === 'nominal' ? 'success' : stat.status === 'warning' ? 'warning' : 'error'}
              variant="outlined"
              sx={{ fontWeight: 600, height: 20 }}
            />
            <IconButton
              size="small"
              onClick={(e) => { e.stopPropagation(); onPinToggle(stat.key); }}
              aria-label={isPinned ? 'Unpin tile' : 'Pin tile'}
              sx={{ color: isPinned ? 'primary.main' : 'text.secondary' }}
            >
              <PersonIcon fontSize="small" />
            </IconButton>
          </Box>
        </Box>
        {stat.change && (
          <Typography variant="caption" color="text.secondary">
            {stat.change.value >= 0 ? '+' : ''}{stat.change.value} {stat.change.period}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyStateTile({ label, icon, onAction, actionLabel }: {
  label: string;
  icon: React.ReactNode;
  onAction?: () => void;
  actionLabel?: string;
}) {
  return (
    <Card elevation={0} sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 2 }}>
      <CardContent sx={{ p: 3, textAlign: 'center' }}>
        <Avatar
          sx={{
            width: 48,
            height: 48,
            mx: 'auto',
            mb: 1.5,
            bgcolor: 'action.hover',
            color: 'text.secondary',
          }}
        >
          {icon}
        </Avatar>
        <Typography variant="body1" color="text.secondary" gutterBottom>
          {label}
        </Typography>
        {onAction && actionLabel && (
          <Button
            variant="outlined"
            size="small"
            startIcon={<AddIcon fontSize="small" />}
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function MobileCarousel({ tiles, selectedIndex, onNavigate, onTileClick }: {
  tiles: StatTileData[];
  selectedIndex: number;
  onNavigate: (dir: 'prev' | 'next') => void;
  onTileClick: (key: StatKey) => void;
}) {
  const currentTile = tiles[selectedIndex];
  const theme = useTheme();

  return (
    <Box sx={{ position: 'relative' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <IconButton
          onClick={() => onNavigate('prev')}
          disabled={selectedIndex === 0}
          aria-label="Previous tile"
          sx={{ color: 'text.secondary' }}
        >
          <ChevronLeftIcon />
        </IconButton>
        <Box sx={{ flex: 1, overflow: 'hidden' }}>
          <StatTile stat={currentTile} onClick={() => onTileClick(currentTile.key)} isPinned={false} onPinToggle={() => {}} />
        </Box>
        <IconButton
          onClick={() => onNavigate('next')}
          disabled={selectedIndex === tiles.length - 1}
          aria-label="Next tile"
          sx={{ color: 'text.secondary' }}
        >
          <ChevronRightIcon />
        </IconButton>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5, mt: 1.5 }}>
        {tiles.map((_, i) => (
          <Box
            key={i}
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: i === selectedIndex ? 'primary.main' : 'divider',
              transition: 'background-color 0.2s ease',
            }}
          />
        ))}
      </Box>
    </Box>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  const [statTiles, setStatTiles] = useState<StatTileData[]>([]);
  const [chartData, setChartData] = useState<DataPoint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [pinnedTiles, setPinnedTiles] = useState<StatKey[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('dashboard-pinned-tiles');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity?: 'success' | 'error' | 'info' }>({ open: false, message: '' });
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const allTileKeys: StatKey[] = ['activeAgents', 'totalTasks', 'pendingApprovals', 'unreadMessages'];

  const visibleTiles = useMemo(() => {
    if (pinnedTiles.length === 0) return statTiles;
    const pinned = statTiles.filter(t => pinnedTiles.includes(t.key));
    const unpinned = statTiles.filter(t => !pinnedTiles.includes(t.key));
    return [...pinned, ...unpinned];
  }, [statTiles, pinnedTiles]);

  const tileDefinitions: Record<StatKey, Omit<StatTileData, 'value' | 'change' | 'status'>> = {
    activeAgents: {
      key: 'activeAgents',
      label: 'Active Agents',
      icon: <PeopleIcon fontSize="medium" />,
      route: '/activity',
      color: 'primary',
    },
    totalTasks: {
      key: 'totalTasks',
      label: 'Total Tasks',
      icon: <AssignmentIcon fontSize="medium" />,
      route: '/tasks',
      color: 'secondary',
    },
    pendingApprovals: {
      key: 'pendingApprovals',
      label: 'Pending Approvals',
      icon: <GavelIcon fontSize="medium" />,
      route: '/approvals?status=pending',
      color: 'warning',
    },
    unreadMessages: {
      key: 'unreadMessages',
      label: 'Unread Messages',
      icon: <MailIcon fontSize="medium" />,
      route: '/chat',
      color: 'info',
    },
  };

  const fetchData = useCallback(async () => {
    if (!authContext) return;
    setError(null);
    setLoading(true);

    try {
      const [divRes, staffRes, approvalsRes, executionsRes, throughputRes, tasksRes] = await Promise.allSettled([
        apiGet<{ divisions: any[] }>('/api/divisions'),
        apiGet<{ staff: any[] }>('/api/staff'),
        apiGet<{ pending_count: number }>('/api/approvals/pending-count'),
        apiGet<{ pending_count: number }>('/api/executions/pending-count'),
        apiGet<{ data: DataPoint[] }>(`/api/metrics/throughput?range=${timeRange}`),
        apiGet<{ tasks: any[] }>('/api/tasks'),
      ]);

      const divisions = divRes.status === 'fulfilled' ? divRes.value.divisions || [] : [];
      const staff = staffRes.status === 'fulfilled' ? staffRes.value.staff || [] : [];
      const pendingApprovals = approvalsRes.status === 'fulfilled' ? approvalsRes.value.pending_count || 0 : 0;
      const pendingExecutions = executionsRes.status === 'fulfilled' ? executionsRes.value.pending_count || 0 : 0;
      const throughput = throughputRes.status === 'fulfilled' ? throughputRes.value.data || [] : [];
      const tasks = tasksRes.status === 'fulfilled' ? tasksRes.value.tasks || [] : [];

      const activeAgents = staff.filter((s: any) => s.status === 'active').length;
      const totalAgents = staff.length;
      const activeDivisions = divisions.filter((d: any) => d.head_staff_id).length;
      const totalTasks = tasks.length;

      const baseTiles: StatTileData[] = [
        {
          ...tileDefinitions.activeAgents,
          value: activeAgents,
          change: { value: activeAgents - (totalAgents - activeAgents), period: 'vs total' },
          status: activeAgents === totalAgents && totalAgents > 0 ? 'nominal' : activeAgents > 0 ? 'warning' : 'critical',
        },
        {
          ...tileDefinitions.totalTasks,
          value: totalTasks,
          change: { value: totalTasks, period: 'total' },
          status: totalTasks > 0 ? 'nominal' : 'warning',
        },
        {
          ...tileDefinitions.pendingApprovals,
          value: pendingApprovals,
          change: { value: pendingApprovals, period: 'awaiting review' },
          status: pendingApprovals === 0 ? 'nominal' : pendingApprovals <= 5 ? 'warning' : 'critical',
        },
        {
          ...tileDefinitions.unreadMessages,
          value: 0,
          change: { value: 0, period: 'unread' },
          status: 'nominal',
        },
      ];

      setStatTiles(baseTiles);

      if (throughput.length > 0) {
        setChartData(throughput);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  }, [authContext, timeRange]);

  const handlePinToggle = useCallback((key: StatKey) => {
    setPinnedTiles(prev => {
      const next = prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key];
      localStorage.setItem('dashboard-pinned-tiles', JSON.stringify(next));
      return next;
    });
  }, []);

  const handleTileClick = useCallback((key: StatKey) => {
    const tile = tileDefinitions[key];
    if (isMobile) {
      router.push(tile.route);
    } else {
      setSnackbar({ open: true, message: `Opening ${tile.label}...`, severity: 'info' });
      setTimeout(() => router.push(tile.route), 150);
    }
  }, [router, isMobile]);

  const handleRefresh = useCallback(() => {
    fetchData();
    setSnackbar({ open: true, message: 'Data refreshed', severity: 'success' });
  }, [fetchData]);

  const handleExportPDF = useCallback(async () => {
    setSnackbar({ open: true, message: 'Preparing PDF export...', severity: 'info' });
    try {
      const response = await fetch('/api/dashboard/export?format=pdf');
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dashboard-${new Date().toISOString().split('T')[0]}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
        setSnackbar({ open: true, message: 'PDF downloaded', severity: 'success' });
      } else {
        setSnackbar({ open: true, message: 'Export failed', severity: 'error' });
      }
    } catch {
      setSnackbar({ open: true, message: 'Export failed', severity: 'error' });
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress size={32} thickness={3} color="primary" />
      </Box>
    );
  }

  if (!authContext) {
    return null;
  }

  const hasData = statTiles.some(t => t.value > 0);

  return (
    <DashboardTemplate
      header={
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 3,
            py: 1,
            height: 56,
            gap: 2,
            flexWrap: 'wrap',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box component="nav" aria-label="Breadcrumb" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: -4 }}>
              <Link href="/" style={{ textDecoration: 'none' }}>
                <Typography variant="caption" color="text.secondary" sx={{ '&:hover': { color: 'text.primary' } }}>
                  Home
                </Typography>
              </Link>
              <Typography variant="caption" color="text.disabled">/</Typography>
              <Typography variant="caption" color="text.primary" sx={{ fontWeight: 500 }}>
                Dashboard
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TrendingUpIcon sx={{ fontSize: 24, color: '#90caf9' }} />
              <Typography variant="h6" sx={{ fontWeight: 500, fontSize: '1.125rem' }}>
                Control Panel
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tooltip title={`Time range: ${timeRange === '7d' ? '7 days' : timeRange === '30d' ? '30 days' : '90 days'}`} arrow>
              <IconButton
                onClick={() => {
                  setAnchorEl(null);
                  setTimeRange(prev => prev === '7d' ? '30d' : prev === '30d' ? '90d' : '7d');
                }}
                size="small"
                aria-label="Cycle time range"
              >
                <Typography variant="caption" sx={{ textTransform: 'uppercase', fontWeight: 600 }}>
                  {timeRange.toUpperCase()}
                </Typography>
              </IconButton>
            </Tooltip>
            <Tooltip title="Refresh all" arrow>
              <IconButton onClick={handleRefresh} size="small" aria-label="Refresh dashboard data" disabled={loading}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Export PDF" arrow>
              <IconButton onClick={handleExportPDF} size="small" aria-label="Export dashboard as PDF">
                <DownloadIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Settings" arrow>
              <IconButton onClick={() => router.push('/settings')} size="small" aria-label="Open settings">
                <SettingsIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      }
    >
      {error && (
        <Alert
          severity="error"
          sx={{
            mb: 3,
            borderRadius: 2,
            backgroundColor: 'rgba(229,72,77,0.1)',
            border: '1px solid',
            borderColor: 'error.main',
            color: 'error.main',
            '& .MuiAlert-action': { color: 'error.main' },
          }}
          action={
            <IconButton size="small" onClick={handleRefresh} aria-label="Retry loading data">
              <RefreshIcon fontSize="small" />
            </IconButton>
          }
        >
          {error}
        </Alert>
      )}

      {!hasData && !loading ? (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
            Welcome to Council Bridge
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 600, mt: 1 }}>
            Your governance platform is ready. Set up your organization to start tracking agents, tasks, approvals, and council discussions.
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mt: 3 }}>
            <Box sx={{ flex: '1 1 calc(25% - 24px)', minWidth: 280 }}>
              <EmptyStateTile
                label="No divisions created"
                icon={<AddIcon />}
                onAction={() => router.push('/organization')}
                actionLabel="Create Division"
              />
            </Box>
            <Box sx={{ flex: '1 1 calc(25% - 24px)', minWidth: 280 }}>
              <EmptyStateTile
                label="No staff invited"
                icon={<PersonIcon />}
                onAction={() => router.push('/organization')}
                actionLabel="Invite Staff"
              />
            </Box>
            <Box sx={{ flex: '1 1 calc(25% - 24px)', minWidth: 280 }}>
              <EmptyStateTile
                label="No tasks defined"
                icon={<AssignmentIcon />}
                onAction={() => router.push('/tasks')}
                actionLabel="Create Task"
              />
            </Box>
            <Box sx={{ flex: '1 1 calc(25% - 24px)', minWidth: 280 }}>
              <EmptyStateTile
                label="Council seats vacant"
                icon={<PeopleIcon />}
                onAction={() => router.push('/council')}
                actionLabel="View Council"
              />
            </Box>
          </Box>
        </Box>
      ) : (
        <>
          {isMobile ? (
            <MobileCarousel
              tiles={visibleTiles}
              selectedIndex={carouselIndex}
              onNavigate={(dir) => setCarouselIndex(prev =>
                dir === 'next' ? Math.min(prev + 1, visibleTiles.length - 1) : Math.max(prev - 1, 0)
              )}
              onTileClick={handleTileClick}
            />
          ) : (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mb: 4 }}>
              {visibleTiles.map((stat) => (
                <Box key={stat.key} sx={{ flex: '1 1 calc(25% - 24px)', minWidth: 280 }}>
                  <StatTile
                    stat={stat}
                    onClick={() => handleTileClick(stat.key)}
                    isPinned={pinnedTiles.includes(stat.key)}
                    onPinToggle={handlePinToggle}
                  />
                </Box>
              ))}
            </Box>
          )}

          <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Combined Throughput
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {(['7d', '30d', '90d'] as const).map(range => (
                    <Button
                      key={range}
                      size="small"
                      variant={timeRange === range ? 'contained' : 'outlined'}
                      onClick={() => setTimeRange(range)}
                    >
                      {range === '7d' ? '7D' : range === '30d' ? '30D' : '90D'}
                    </Button>
                  ))}
                </Box>
              </Box>
              <ThroughputChart
                data={chartData}
                error={error}
                onRefresh={handleRefresh}
                height={320}
              />
            </CardContent>
          </Card>
        </>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={snackbar.severity || 'info'}
          sx={{ width: '100%', minWidth: 300 }}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardTemplate>
  );
}