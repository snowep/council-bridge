'use client';

import {
  Card, CardContent, Typography, Button,
  List, ListItem, ListItemButton, ListItemText, Box
} from '@mui/material';
import { RefreshOutlined, CheckCircle } from '@mui/icons-material';
import React from 'react';
import { LoadingSkeleton } from '@/components/molecules/feedback';
import { ErrorStateWithRetry } from '@/components/molecules/feedback';
import { StatusChip } from '@/components/molecules/status';

export interface AttentionItem {
  id: string;
  title: string;
  description?: string;
  type: 'approval' | 'execution';
  status: string;
  created_at?: string;
  href?: string;
}

export interface AttentionQueueProps {
  title: string;
  items: AttentionItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  renderItem?: (item: AttentionItem) => React.ReactNode;
}

const getStatusColor = (status: string): 'primary' | 'secondary' | 'warning' | 'error' | 'success' => {
  if (status === 'pending') return 'warning';
  if (status === 'approved' || status === 'completed') return 'success';
  if (status === 'rejected' || status === 'failed') return 'error';
  return 'primary';
};

const getTypeLabel = (type: string) => (type === 'approval' ? 'Approval' : 'Execution');

export function AttentionQueue({
  title,
  items,
  loading,
  error,
  onRetry,
  renderItem,
}: AttentionQueueProps) {
  if (loading) {
    return (
      <Card elevation={1}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{title}</Typography>
          <LoadingSkeleton variant="rectangular" rows={3} height={64} />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card elevation={1}>
        <CardContent>
          <ErrorStateWithRetry
            title={title}
            message={error}
            onRetry={onRetry}
            retryLabel="Retry"
          />
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card elevation={1}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{title}</Typography>
          <Box sx={{ py: 3, textAlign: 'center' }}>
            <CheckCircle fontSize="large" sx={{ mb: 1, color: 'success.main' }} />
            <Typography variant="body2" color="text.secondary">No pending items</Typography>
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
          {items.map((item) => (
            <div key={item.id}>
              {renderItem ? (
                renderItem(item)
              ) : (
                <ListItem disablePadding sx={{ '&:not(:last-child)': { borderBottom: '1px solid', borderColor: 'divider' } } }>
                  <ListItemButton
                    onClick={() => item.href && (window.location.href = item.href || window.location.pathname)}
                    sx={{ py: 1.5, px: 1 }}
                  >
                    <ListItemText
                      primary={
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>{item.title}</Typography>
                      }
                      secondary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                          <StatusChip
                            label={getTypeLabel(item.type)}
                            status={getStatusColor(item.status)}
                            size="small"
                            variant="outlined"
                          />
                          {item.description && (
                            <Typography variant="caption" color="text.secondary">{item.description}</Typography>
                          )}
                        </Box>
                      }
                    />
                  </ListItemButton>
                </ListItem>
              )}
            </div>
          ))}
        </List>
        {items.length > 5 && (
          <Box sx={{ mt: 2 }}>
            <Button size="small" endIcon={<RefreshOutlined />}>
              View All
            </Button>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

export default AttentionQueue;