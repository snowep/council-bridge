import { Box, Container, Toolbar } from '@mui/material';

export interface CouncilViewTemplateProps {
  sidebar?: React.ReactNode;
  header?: React.ReactNode;
  mainContent: React.ReactNode;
  chatPanel?: React.ReactNode;
  position?: 'sidebar-left' | 'sidebar-right';
}

export function CouncilViewTemplate({
  sidebar,
  header,
  mainContent,
  chatPanel,
  position = 'sidebar-right',
}: CouncilViewTemplateProps) {
  const isSidebarLeft = position === 'sidebar-left';

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {sidebar && isSidebarLeft && (
        <Box
          component="nav"
          sx={{
            width: 280,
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
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <Box sx={{ display: 'flex', gap: 2, p: 2 }}>
            {mainContent && (
              <Box sx={{ flexGrow: 1, overflow: 'auto' }}>{mainContent}</Box>
            )}
            {chatPanel && (
              <Box
                sx={{
                  width: 400,
                  minWidth: 320,
                  borderLeft: 1,
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {chatPanel}
              </Box>
            )}
          </Box>
        </Container>
      </Box>
      {sidebar && !isSidebarLeft && (
        <Box
          component="nav"
          sx={{
            width: 280,
            flexShrink: 0,
            transition: 'width 0.3s ease',
            overflow: 'hidden',
            bgcolor: 'background.paper',
            borderLeft: 1,
            borderColor: 'divider',
          }}
        >
          {sidebar}
        </Box>
      )}
    </Box>
  );
}