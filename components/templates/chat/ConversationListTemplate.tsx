import { Box, Container, Toolbar, Divider } from '@mui/material';

export interface ConversationListTemplateProps {
  sidebar?: React.ReactNode;
  header?: React.ReactNode;
  searchBar?: React.ReactNode;
  conversationList: React.ReactNode;
  loading?: boolean;
  error?: React.ReactNode;
  children?: React.ReactNode;
}

export function ConversationListTemplate({
  sidebar,
  header,
  searchBar,
  conversationList,
  loading,
  error,
  children,
}: ConversationListTemplateProps) {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {sidebar && (
        <Box
          component="nav"
          sx={{
            width: 320,
            flexShrink: 0,
            borderRight: 1,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            display: 'flex',
            flexDirection: 'column',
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
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {searchBar && (
              <Box sx={{ px: 2, pb: 2 }}>
                {searchBar}
                <Divider sx={{ mt: 2 }} />
              </Box>
            )}
            <Box sx={{ flexGrow: 1, overflow: 'auto', px: 2 }}>{conversationList}</Box>
            {children && <Box sx={{ px: 2 }}>{children}</Box>}
          </Box>
        </Container>
      </Box>
    </Box>
  );
}