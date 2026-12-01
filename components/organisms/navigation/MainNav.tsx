'use client';

import { Box, Typography, IconButton, ListItemButton } from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  Task as TaskIcon,
  Description as DescriptionIcon,
  FlashOn as FlashOnIcon,
  Event as EventIcon,
  Memory as MemoryIcon,
  Timeline as TimelineIcon,
  Person as PersonIcon,
  Settings as SettingsIcon,
  Chat as ChatIcon,
  CloseOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';

interface NavItem {
  key: string;
  label: string;
  href: string;
  Icon: typeof DashboardIcon;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/dashboard', Icon: DashboardIcon },
  { key: 'chat', label: 'Chat', href: '/chat', Icon: ChatIcon },
  { key: 'council', label: 'Council', href: '/council', Icon: PeopleIcon },
  { key: 'tasks', label: 'Tasks', href: '/tasks', Icon: TaskIcon },
  { key: 'deliverables', label: 'Deliverables', href: '/deliverables', Icon: DescriptionIcon },
  { key: 'approvals', label: 'Approvals', href: '/approvals', Icon: FlashOnIcon },
  { key: 'executions', label: 'Executions', href: '/executions', Icon: FlashOnIcon },
  { key: 'meetings', label: 'Meetings', href: '/meetings', Icon: EventIcon },
  { key: 'activity', label: 'Activity', href: '/activity', Icon: TimelineIcon },
  { key: 'memory', label: 'Memory', href: '/memory', Icon: MemoryIcon },
  { key: 'organization', label: 'Organization', href: '/organization', Icon: PeopleIcon },
  { key: 'profile', label: 'Profile', href: '/profile', Icon: PersonIcon },
  { key: 'settings', label: 'Settings', href: '/settings', Icon: SettingsIcon },
];

interface MainNavProps {
  collapsed: boolean;
  onToggle: () => void;
  isActive: (path: string) => boolean;
}

export function MainNav({ collapsed, onToggle, isActive }: MainNavProps) {
  const router = useRouter();

  const handleClick = (href: string) => {
    router.push(href);
  };

  return (
    <Box
      sx={{
        flexShrink: 0,
        width: collapsed ? 64 : 280,
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        overflow: 'auto',
      }}
    >
      {/* Header with toggle */}
      <Box onClick={onToggle} sx={{ p: 1, cursor: 'pointer' }}>
        {collapsed ? (
          <IconButton size="small">
            <CloseOutlined />
          </IconButton>
        ) : (
          <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>
            Council Bridge
          </Typography>
        )}
      </Box>

      {/* Navigation items */}
      <Box sx={{ flex: 1, py: 1 }}>
        {NAV_ITEMS.map((item) => (
          <ListItemButton
            key={item.key}
            onClick={() => handleClick(item.href)}
            selected={isActive(item.key)}
            sx={{
              justifyContent: collapsed ? 'center' : 'flex-start',
              px: collapsed ? 1 : 2,
              minHeight: 40,
            }}
          >
            <item.Icon
              sx={{
                fontSize: 20,
                mr: collapsed ? 0 : 2,
                color: isActive(item.key) ? 'primary.main' : 'text.secondary',
              }}
            />
            {!collapsed && (
              <Typography
                variant="body2"
                sx={{
                  fontWeight: isActive(item.key) ? 600 : 400,
                }}
              >
                {item.label}
              </Typography>
            )}
          </ListItemButton>
        ))}
      </Box>
    </Box>
  );
}