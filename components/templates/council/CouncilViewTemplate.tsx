import { Box, Container, Toolbar, useMediaQuery, useTheme } from '@mui/material';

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
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.between('md', 'lg'));
  const isSidebarLeft = position === 'sidebar-left';

  // On mobile, stack content without sidebar to avoid horizontal overflow
  // Chat panel becomes collapsible drawer or hidden
  const isCompact = isMobile || isTablet;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', width: '100%', overflow: 'hidden' }}>
      {/* Desktop sidebar left */}
      {sidebar && isSidebarLeft && !isCompact && (
        <Box
          component="nav"
          aria-label="Main navigation"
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
            width: '100%',
          }}
        >
          <Box
            sx={{
              display: isCompact ? 'block' : 'flex',
              gap: 2,
              p: 2,
              width: '100%',
              boxSizing: 'border-box',
            }}
          >
            {mainContent && (
              <Box
                sx={{
                  flexGrow: 1,
                  overflow: 'auto',
                  minWidth: 0,
                }}
              >
                {mainContent}
              </Box>
            )}
            {chatPanel && (
              <Box
                sx={{
                  width: isCompact ? '100%' : 400,
                  minWidth: isCompact ? 0 : 320,
                  maxWidth: isCompact ? 560 : 'none',
                  borderLeft: isCompact ? 'none' : 1,
                  borderTop: isCompact ? 1 : 'none',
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
      {/* Desktop sidebar right */}
      {sidebar && !isSidebarLeft && !isCompact && (
        <Box
          component="nav"
          aria-label="Main navigation"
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