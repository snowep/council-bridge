'use client';

import {
  Card, CardContent, Typography, Button, List, ListItem,
  ListItemButton, ListItemIcon, ListItemText, Box
} from '@mui/material';
import { RefreshOutlined, CheckCircle, Info } from '@mui/icons-material';
import React from 'react';
import { LoadingSkeleton } from '@/components/molecules/feedback';
import { ErrorStateWithRetry } from '@/components/molecules/feedback';
import { StatusChip } from '@/components/molecules/status';

export interface ActivityItem {
  id: string;
  title: string;
  time: string;
  type: 'task' | 'deliverable' | 'staff' | 'division' | 'approval' | 'execution' | 'message' | 'meeting';
  href?: string;
  metadata?: Record<string, unknown>;
}

export interface ActivityListProps {
  title: string;
  items: ActivityItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  maxItems?: number;
}

const ACTIVITY_TYPE_CONFIG: Record<ActivityItem['type'], { icon: React.ReactNode; label: string; color: string }> = {
  task: { icon: <Info fontSize="small" color="info" />, label: 'Task', color: 'info' },
  deliverable: { icon: <CheckCircle fontSize="small" color="success" />, label: 'Deliverable', color: 'success' },
  staff: { icon: <CheckCircle fontSize="small" color="success" />, label: 'Staff', color: 'success' },
  division: { icon: <CheckCircle fontSize="small" color="primary" />, label: 'Division', color: 'primary' },
  approval: { icon: <CheckCircle fontSize="small" color="warning" />, label: 'Approval', color: 'warning' },
  execution: { icon: <CheckCircle fontSize="small" color="secondary" />, label: 'Execution', color: 'secondary' },
  message: { icon: <CheckCircle fontSize="small" color="primary" />, label: 'Message', color: 'primary' },
  meeting: { icon: <CheckCircle fontSize="small" color="warning" />, label: 'Meeting', color: 'warning' },
};

export function ActivityList({
  title,
  items,
  loading,
  error,
  onRetry,
  maxItems = 10,
}: ActivityListProps) {
  if (loading) {
    return (
      <Card elevation={1}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{title}</Typography>
          <LoadingSkeleton variant="rectangular" rows={3} height={56} />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card elevation={1}>
        <CardContent>
          <ErrorStateWithRetry
            title="Failed to load activity"
            message={error}
            onRetry={onRetry}
            retryLabel="Retry"
          />
        </CardContent>
      </Card>
    );
  }

  const displayItems = items.slice(0, maxItems);

  if (displayItems.length === 0) {
    return (
      <Card elevation={1}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{title}</Typography>
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Info fontSize="large" sx={{ mb: 1, color: 'text.secondary' }} />
            <Typography variant="body2" color="text.secondary">No recent activity</Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card elevation={1}>
      <CardContent>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{title}</Typography>
        <List dense sx={{ p: 0 }}>
          {displayItems.map((item, idx) => {
            const config = ACTIVITY_TYPE_CONFIG[item.type];
            return (
              <ListItem
                key={item.id}
                disablePadding
                sx={{
                  borderBottom: idx < displayItems.length - 1 ? '1px solid' : 'none',
                  borderColor: 'divider',
                }}
              >
                <ListItemButton
                  onClick={() => item.href && (window.location.href = item.href || window.location.pathname)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (item.href) window.location.href = item.href || window.location.pathname; }}}
                  sx={{ py: 1.5, px: 1, cursor: item.href ? 'pointer' : 'default' }}
                  aria-label={item.href ? item.title : undefined}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: config.color, flexShrink: 0 }}>
                    {config.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Typography variant="body2" component="span">{item.title}</Typography>
                    }
                    secondary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <StatusChip label={config.label} status={config.color} size="small" variant="outlined" />
                        <Typography variant="caption" color="text.secondary">{item.time}</Typography>
                      </Box>
                    }
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
        {items.length > maxItems && (
          <Box sx={{ mt: 2 }}>
            <Button size="small" endIcon={<RefreshOutlined />}>
              View All Activity
            </Button>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

export default ActivityList;