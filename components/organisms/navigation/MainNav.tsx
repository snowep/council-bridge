'use client';

import { Box, Toolbar, Typography, IconButton } from '@mui/material';
import { MenuOpenOutlined, CloseOutlined } from '@mui/icons-material';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'council', label: 'Council' },
  { key: 'organization', label: 'Organization' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'deliverables', label: 'Deliverables' },
  { key: 'approvals', label: 'Approvals' },
  { key: 'executions', label: 'Executions' },
  { key: 'meetings', label: 'Meetings' },
  { key: 'memory', label: 'Memory' },
  { key: 'activity', label: 'Activity' },
  { key: 'profile', label: 'Profile' },
  { key: 'settings', label: 'Settings' },
];

export function MainNav({
  collapsed,
  onToggle,
  isActive,
}: {
  collapsed: boolean;
  onToggle: () => void;
  isActive: (path: string) => boolean;
}) {
  // Simplified: just render a toolbar with links
  return (
    <Box
      sx={{
        flexShrink: 0,
        width: collapsed ? 64 : 280,
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'divider',
      }}
    >
      <Toolbar onClick={onToggle} sx={{ p: 1, cursor: 'pointer' }}>
        {collapsed ? (
          <CloseOutlined />
        ) : (
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Council Bridge
          </Typography>
        )}
      </Toolbar>
      <Box sx={{ p: 2 }}>
        {NAV_ITEMS.map((item) => (
          <Box key={item.key} sx={{ p: 1 }}>
            <IconButton
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                color: isActive(item.key) ? 'primary' : 'text.secondary',
              }}
            >
              {'icon-placeholder'}
              <Typography variant="body2" sx={{ ml: 2 }}>
                {item.label}
              </Typography>
            </IconButton>
          </Box>
        ))}
      </Box>
    </Box>
  );
}