'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Card,
  Chip,
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Tooltip,
  Avatar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Pagination,
  Skeleton,
} from '@mui/material';
import {
  History,
  Task,
  Description,
  Person,
  Business,
  HowToVote,
  PlayArrow,
  Message,
  Event,
  RefreshOutlined,
  SearchOutlined,
  FilterListOutlined,
} from '@mui/icons-material';
import { useAuth } from '@/components/providers/auth-context';
import { useRouter } from 'next/navigation';
import type { ActivityItem } from '@/types/api';
import { apiGet, getErrorMessage } from '@/lib/api-client';

const ACTIVITY_TYPES: ActivityItem['type'][] = ['task', 'deliverable', 'staff', 'division', 'approval', 'execution', 'message', 'meeting'];

const TYPE_LABELS: Record<ActivityItem['type'], string> = {
  task: 'Task', deliverable: 'Deliverable', staff: 'Staff', division: 'Division',
  approval: 'Approval', execution: 'Execution', message: 'Message', meeting: 'Meeting',
};

const TYPE_ICONS: Record<ActivityItem['type'], React.ReactElement> = {
  task: <Task fontSize="small" />, deliverable: <Description fontSize="small" />,
  staff: <Person fontSize="small" />, division: <Business fontSize="small" />,
  approval: <HowToVote fontSize="small" />, execution: <PlayArrow fontSize="small" />,
  message: <Message fontSize="small" />, meeting: <Event fontSize="small" />,
};

const TYPE_COLORS: Record<ActivityItem['type'], 'primary' | 'secondary' | 'info' | 'success' | 'warning' | 'error' | 'default'> = {
  task: 'primary', deliverable: 'info', staff: 'secondary', division: 'primary',
  approval: 'warning', execution: 'success', message: 'default', meeting: 'default',
};

const DEFAULT_PAGE_SIZE = 20;

const formatTime = (timeStr: string): string => {
  const date = new Date(timeStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};

interface FilterState {
  types: ActivityItem['type'][];
  search: string;
  dateFrom: string;
  dateTo: string;
}

export default function ActivityPage() {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [filters, setFilters] = useState<FilterState>({ types: [], search: '', dateFrom: '', dateTo: '' });
  const [filterOpen, setFilterOpen] = useState(false);
  const isFounder = authContext?.owner_type === 'founder';

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <Skeleton variant="text" />
      </Box>
    );
  }

  if (!authContext) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / DEFAULT_PAGE_SIZE));

  const fetchActivity = useCallback(async (pageNum: number) => {
    try {
      setError(null);
      if (pageNum === 1) setLoading(true);

      const params = new URLSearchParams({
        limit: DEFAULT_PAGE_SIZE.toString(),
        offset: ((pageNum - 1) * DEFAULT_PAGE_SIZE).toString(),
      });

      if (filters.types.length > 0) params.set('types', filters.types.join(','));
      if (filters.search) params.set('search', filters.search);
      if (filters.dateFrom) params.set('date_from', filters.dateFrom);
      if (filters.dateTo) params.set('date_to', filters.dateTo);

      const response = await apiGet<{ activity: ActivityItem[]; total_count: number }>(`/api/activity?${params.toString()}`);

      if (pageNum === 1) {
        setActivity(response.activity);
      } else {
        setActivity(prev => [...prev, ...response.activity]);
      }

      setTotalCount(response.total_count || response.activity.length);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to load activity'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    setPage(1);
    fetchActivity(1);
  }, [fetchActivity]);

  const handlePageChange = (_: unknown, newPage: number) => {
    setPage(newPage);
    fetchActivity(newPage);
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    fetchActivity(1);
  };

  const handleFilterChange = (key: keyof FilterState, value: any) => setFilters(prev => ({ ...prev, [key]: value }));
  const hasActiveFilters = filters.types.length > 0 || filters.search || filters.dateFrom || filters.dateTo;

  const renderSkeletonRow = (index: number) => (
    <TableRow key={index}>
      <TableCell><Skeleton variant="circular" width={32} height={32} /></TableCell>
      <TableCell><Skeleton variant="text" width="60%" /></TableCell>
      <TableCell><Skeleton variant="text" width="80%" /></TableCell>
      <TableCell><Skeleton variant="text" width="40%" /></TableCell>
    </TableRow>
  );

  return (
    <Box sx={{ width: '100%', pb: 4 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', mb: 3, gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>Activity</Typography>
          <Typography variant="body2" color="text.secondary">
            {isFounder ? 'Organization-wide activity feed' : 'Your recent activity'}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
          <Tooltip title={filterOpen ? 'Hide filters' : 'Show filters'}>
            <IconButton
              onClick={() => setFilterOpen(!filterOpen)}
              color={hasActiveFilters ? 'primary' : 'inherit'}
              aria-label={filterOpen ? 'Hide filters' : 'Show filters'}
              aria-expanded={filterOpen}
            >
              <FilterListOutlined />
            </IconButton>
          </Tooltip>
          <Button variant="outlined" startIcon={<RefreshOutlined />} onClick={() => fetchActivity(page)}>
            Refresh
          </Button>
        </Box>
      </Box>

      {filterOpen && (
        <Paper sx={{ p: 2, mb: 3, border: hasActiveFilters ? '1px solid' : 0, borderColor: 'primary.main' }}>
          <Box component="form" onSubmit={handleSearchSubmit} sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-end' }}>
            <TextField
              placeholder="Search activity..."
              size="small"
              value={filters.search}
              onChange={e => handleFilterChange('search', e.target.value)}
              sx={{ flexGrow: 1, minWidth: 200 }}
              variant="outlined"
            />
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel id="type-filter-label">Type</InputLabel>
              <Select
                labelId="type-filter-label"
                value={filters.types}
                label="Type"
                multiple
                onChange={e => handleFilterChange('types', Array.isArray(e.target.value) ? e.target.value : [])}
                renderValue={selected => selected.length ? TYPE_LABELS[(selected as ActivityItem['type'][])[0]] : 'All types'}
              >
                {ACTIVITY_TYPES.map(type => (
                  <MenuItem key={type} value={type}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {TYPE_ICONS[type]}
                      <Typography variant="body2">{TYPE_LABELS[type]}</Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button type="submit" variant="contained" startIcon={<SearchOutlined />}>
              Apply
            </Button>
          </Box>
        </Paper>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)} aria-live="polite">
          {error}
          <Button startIcon={<RefreshOutlined />} onClick={() => { setLoading(true); fetchActivity(page); }} size="small" sx={{ mx: 1 }}>
            Retry
          </Button>
        </Alert>
      )}

      <Card>
        <TableContainer>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell style={{ width: 48 }}>Type</TableCell>
                <TableCell>Activity</TableCell>
                <TableCell style={{ width: 140, whiteSpace: 'nowrap' }}>Time</TableCell>
                <TableCell style={{ width: 200 }}>Context</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && page === 1 ? (
                Array.from({ length: 5 }).map((_, index) => renderSkeletonRow(index))
              ) : activity.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                    <Box sx={{ textAlign: 'center' }}>
                      <History sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                      <Typography variant="h6" gutterBottom color="text.secondary">
                        {hasActiveFilters ? 'No activity matches your filters' : 'No recent activity found'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {hasActiveFilters ? 'Try adjusting your search or filter criteria.' : 'Activity will appear here as actions occur.'}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                activity.map(item => (
                  <TableRow key={item.id} hover sx={{ cursor: 'pointer' }}>
                    <TableCell>
                      <Tooltip title={TYPE_LABELS[item.type]} arrow>
                        <Avatar
                          sx={{
                            width: 32, height: 32, fontSize: '0.75rem',
                            bgcolor: (theme) => (TYPE_COLORS[item.type] === 'primary' ? theme.palette.primary.light :
                              TYPE_COLORS[item.type] === 'secondary' ? theme.palette.secondary.light :
                              TYPE_COLORS[item.type] === 'info' ? theme.palette.info.light :
                              TYPE_COLORS[item.type] === 'success' ? theme.palette.success.light :
                              TYPE_COLORS[item.type] === 'warning' ? theme.palette.warning.light :
                              TYPE_COLORS[item.type] === 'error' ? theme.palette.error.light :
                              theme.palette.grey[300]),
                            color: (theme) => (TYPE_COLORS[item.type] === 'primary' ? theme.palette.primary.contrastText :
                              TYPE_COLORS[item.type] === 'secondary' ? theme.palette.secondary.contrastText :
                              TYPE_COLORS[item.type] === 'info' ? theme.palette.info.contrastText :
                              TYPE_COLORS[item.type] === 'success' ? theme.palette.success.contrastText :
                              TYPE_COLORS[item.type] === 'warning' ? theme.palette.warning.contrastText :
                              TYPE_COLORS[item.type] === 'error' ? theme.palette.error.contrastText :
                              theme.palette.getContrastText(theme.palette.grey[300])),
                          }}
                          aria-label={`${TYPE_LABELS[item.type]} activity`}
                        >
                          {TYPE_ICONS[item.type]}
                        </Avatar>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 500, display: 'block' }}>{item.title}</Typography>
                      {item.metadata && Object.keys(item.metadata).length > 0 && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                          {Object.entries(item.metadata).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">{formatTime(item.time)}</Typography>
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const meta = item.metadata as Record<string, unknown> | undefined;
                        const actorType = meta?.actor_type;
                        const actorName = meta?.actor_name;
                        return actorType && actorName ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Chip label={String(actorType)} size="small" variant="outlined" sx={{ textTransform: 'capitalize' }} />
                            <Typography variant="body2" sx={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {String(actorName)}
                            </Typography>
                          </Box>
                        ) : null;
                      })()}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {totalPages > 1 && (
          <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
            <Pagination count={totalPages} page={page} onChange={handlePageChange} color="primary" size="small" shape="rounded"
              showFirstButton showLastButton boundaryCount={1} siblingCount={1} aria-label="Activity pagination" />
          </Box>
        )}
      </Card>
    </Box>
  );
}