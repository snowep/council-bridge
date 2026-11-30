import { Box, Container, Toolbar } from '@mui/material';

export interface DashboardTemplateProps {
  sidebar?: React.ReactNode;
  header?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardTemplate({ sidebar, header, children }: DashboardTemplateProps) {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {sidebar && (
        <Box
          component="nav"
          sx={{
            width: sidebar ? 280 : 0,
            flexShrink: 0,
            transition: 'width 0.3s ease',
            overflow: 'hidden',
            bgcolor: 'background.paper',
            borderRight: 1,
            borderColor: 'divider',
          }}
        >
          {sidebar}
        </Box>
      )}
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {header && (
          <Box
            component="header"
            sx={{
              position: 'sticky',
              top: 0,
              zIndex: 1,
              bgcolor: 'background.paper',
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            {header}
            <Toolbar />
          </Box>
        )}
        <Container
          maxWidth={false}
          sx={{
            flexGrow: 1,
            bgcolor: 'background.default',
            overflow: 'auto',
          }}
        >
          {children}
        </Container>
      </Box>
    </Box>
  );
}