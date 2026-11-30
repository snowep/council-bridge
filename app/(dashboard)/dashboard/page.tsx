'use client';

import { useEffect, useState } from 'react';
import { Box, Typography, Button, Alert, CircularProgress } from '@mui/material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import { DashboardTemplate } from '@/components/templates/dashboard';
import StatCard, { StatData } from '@/components/organisms/dashboard/StatCard';
import RefreshIcon from '@mui/icons-material/Refresh';

export default function DashboardPage() {
  const router = useRouter();
  const { authContext, isLoading: authLoading, logout } = useAuth();
  const [stats, setStats] = useState<StatData[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  useEffect(() => {
    if (!authContext) return;

    const fetchStats = async () => {
      setError(null);

      try {
        const token = localStorage.getItem('session_token');
        const headers: Record<string, string> = { Authorization: `Bearer ${token}` };

        const [divRes, staffRes, approvalsRes, executionsRes] = await Promise.allSettled([
          fetch('/api/divisions', { headers }).then(r => r.json()),
          fetch('/api/staff', { headers }).then(r => r.json()),
          fetch('/api/approvals/pending-count', { headers }).then(r => r.json()),
          fetch('/api/executions/pending-count', { headers }).then(r => r.json()),
        ]);

        const setStatsData = (statId: number, result: typeof divRes, transform: (d: any) => number) => {
          setStats(prev => {
            const next = [...prev];
            if (result.status === 'fulfilled' && result.value) {
              const val = transform(result.value);
              next[statId] = { ...next[statId], value: val, loading: false, error: null };
            } else {
              next[statId] = { ...next[statId], loading: false, error: 'Failed to load' };
            }
            return next;
          });
        };

        setStats([
          { label: 'Active Divisions', value: 0, secondary: 'loading...', icon: '🏢' as any, color: 'primary', loading: true, error: null, onClick: () => {} },
          { label: 'Staff Agents', value: 0, secondary: 'loading...', icon: '🤖' as any, color: 'secondary', loading: true, error: null, onClick: () => {} },
          { label: 'Pending Approvals', value: 0, secondary: 'loading...', icon: '⚖️' as any, color: 'warning', loading: true, error: null, onClick: () => {} },
          { label: 'Execution Requests', value: 0, secondary: 'loading...', icon: '⚡' as any, color: 'info', loading: true, error: null, onClick: () => {} },
        ]);

        setStatsData(0, divRes, d => (d.divisions || []).filter((div: any) => div.head_staff_id).length);
        setStatsData(1, staffRes, d => (d.staff || []).filter((s: any) => s.status === 'active').length);
        setStatsData(2, approvalsRes, d => d.pending_count || 0);
        setStatsData(3, executionsRes, d => d.pending_count || 0);
      } catch {
        setError('Failed to load dashboard data');
      }
    };

    fetchStats();
  }, [authContext]);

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

  return (
    <DashboardTemplate sidebar={<Box>Sidebar</Box>}>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        Organization Dashboard
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} action={
          <Button size="small" startIcon={<RefreshIcon />} onClick={() => window.location.reload()}>
            Retry
          </Button>
        }>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 3, mb: 4 }}>
        {stats.map((stat, idx) => (
          <StatCard key={idx} stat={stat} onRetry={() => window.location.reload()} />
        ))}
      </Box>

      <Box sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Welcome, {authContext.owner_id}</Typography>
        <Typography variant="body2" color="text.secondary">
          You are logged in as <strong>{authContext.owner_type}</strong> (Runtime: {authContext.runtime}).
        </Typography>
        <Button variant="outlined" onClick={logout} sx={{ mt: 2 }}>
          Sign Out
        </Button>
      </Box>
    </DashboardTemplate>
  );
}