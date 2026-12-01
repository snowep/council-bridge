'use client';

import { useEffect, useState, useCallback } from 'react';
import { Box, Typography, Alert, CircularProgress, IconButton, Tooltip } from '@mui/material';
import { Refresh as RefreshIcon, Settings as SettingsIcon } from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/app-providers';
import { DashboardTemplate } from '@/components/templates/dashboard';
import { StatTile, StatTileData } from '@/components/organisms/dashboard/StatTile';
import { ThroughputChart, DataPoint } from '@/components/organisms/dashboard/ThroughputChart';
import { Memory as MemoryIcon, People as PeopleIcon, Gavel as GavelIcon, PlayArrow as PlayArrowIcon, TrendingUp as TrendingUpIcon } from '@mui/icons-material';

export default function DashboardPage() {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const [statTiles, setStatTiles] = useState<StatTileData[]>([]);
  const [chartData, setChartData] = useState<DataPoint[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!authContext) return;
    setError(null);

    try {
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };

      const [divRes, staffRes, approvalsRes, executionsRes, throughputRes] = await Promise.allSettled([
        fetch('/api/divisions', { headers }).then(r => r.json()),
        fetch('/api/staff', { headers }).then(r => r.json()),
        fetch('/api/approvals/pending-count', { headers }).then(r => r.json()),
        fetch('/api/executions/pending-count', { headers }).then(r => r.json()),
        fetch('/api/metrics/throughput', { headers }).then(r => r.json()).catch(() => ({ data: [] })),
      ]);

      const divisions = divRes.status === 'fulfilled' ? divRes.value.divisions || [] : [];
      const staff = staffRes.status === 'fulfilled' ? staffRes.value.staff || [] : [];
      const pendingApprovals = approvalsRes.status === 'fulfilled' ? approvalsRes.value.pending_count || 0 : 0;
      const pendingExecutions = executionsRes.status === 'fulfilled' ? executionsRes.value.pending_count || 0 : 0;
      const throughput = throughputRes.status === 'fulfilled' ? throughputRes.value.data || [] : [];

      const activeDivisions = divisions.filter((d: any) => d.head_staff_id).length;
      const activeAgents = staff.filter((s: any) => s.status === 'active').length;
      const totalAgents = staff.length;

      setStatTiles([
        {
          label: 'Active Agents',
          value: activeAgents,
          change: { value: activeAgents - (totalAgents - activeAgents), period: 'vs total' },
          status: activeAgents === totalAgents && totalAgents > 0 ? 'nominal' : activeAgents > 0 ? 'warning' : 'critical',
          icon: <PeopleIcon fontSize="medium" />,
          onClick: () => router.push('/dashboard/activity'),
        },
        {
          label: 'Pending Approvals',
          value: pendingApprovals,
          change: { value: pendingApprovals, period: 'awaiting review' },
          status: pendingApprovals === 0 ? 'nominal' : pendingApprovals <= 5 ? 'warning' : 'critical',
          icon: <GavelIcon fontSize="medium" />,
          onClick: () => router.push('/dashboard/approvals'),
        },
        {
          label: 'Execution Queue',
          value: pendingExecutions,
          change: { value: pendingExecutions, period: 'queued' },
          status: pendingExecutions === 0 ? 'nominal' : pendingExecutions <= 10 ? 'warning' : 'critical',
          icon: <PlayArrowIcon fontSize="medium" />,
          onClick: () => router.push('/dashboard/executions'),
        },
        {
          label: 'Active Divisions',
          value: activeDivisions,
          change: { value: activeDivisions, period: 'of ' + divisions.length },
          status: activeDivisions === divisions.length && divisions.length > 0 ? 'nominal' : activeDivisions > 0 ? 'warning' : 'critical',
          icon: <MemoryIcon fontSize="medium" />,
          onClick: () => router.push('/dashboard/council'),
        },
      ]);

      if (throughput.length > 0) {
        setChartData(throughput);
      }
    } catch {
      setError('Failed to load dashboard data');
    }
  }, [authContext, router]);

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleRefresh = () => {
    fetchData();
  };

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
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <TrendingUpIcon sx={{ fontSize: 24, color: '#90caf9' }} />
            <Typography variant="h6" sx={{ fontWeight: 500, fontSize: '1.125rem' }}>
              Control Panel
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tooltip title="Refresh all" arrow>
              <IconButton onClick={handleRefresh} size="small" aria-label="Refresh dashboard data">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Settings" arrow>
              <IconButton onClick={() => router.push('/dashboard/settings')} size="small" aria-label="Open settings">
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
            borderRadius: 8,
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

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 3, mb: 4, minWidth: 0 }}>
        {statTiles.map((stat, idx) => (
          <StatTile key={idx} stat={stat} onRefresh={handleRefresh} />
        ))}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 3, minWidth: 0 }}>
        <ThroughputChart
          data={chartData}
          error={error}
          onRefresh={handleRefresh}
          height={320}
        />
      </Box>
    </DashboardTemplate>
  );
}