// src/layout/StudentLayout.jsx
import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { 
  Box, 
  AppBar, 
  Toolbar, 
  Typography, 
  IconButton, 
  useMediaQuery, 
  CssBaseline,
  styled
} from '@mui/material';
import { 
  Menu as MenuIcon, 
  Notifications as NotificationsIcon,
  AccountCircle as AccountCircleIcon
} from '@mui/icons-material';
import StudentSidebar from '../components/StudentSidebar';

const MainContent = styled('main')(({ theme, open }) => ({
  flexGrow: 1,
  padding: theme.spacing(3),
  transition: theme.transitions.create('margin', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  marginLeft: 0,
  marginTop: '64px', // Height of the app bar
  [theme.breakpoints.up('md')]: {
    marginLeft: '240px', // Width of the sidebar
    width: `calc(100% - 240px)`,
  },
  ...(open && {
    marginLeft: '240px',
    [theme.breakpoints.down('md')]: {
      marginLeft: 0,
    },
  }),
}));

const StudentLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isMobile = useMediaQuery('(max-width: 900px)');

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <CssBaseline />
      
      {/* App Bar - Only show on mobile */}
      <AppBar
        position="fixed"
        sx={{
          width: '100%',
          backgroundColor: 'white',
          color: 'text.primary',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          zIndex: (theme) => theme.zIndex.drawer + 1,
          display: { xs: 'block', md: 'none' }
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, color: 'text.primary' }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, color: 'text.primary' }}>
            Student Dashboard
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton color="inherit" sx={{ color: 'text.primary' }}>
              <NotificationsIcon />
            </IconButton>
            <IconButton
              edge="end"
              aria-label="account of current user"
              color="inherit"
              sx={{ color: 'text.primary' }}
            >
              <AccountCircleIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Box
        component="nav"
        sx={{
          width: { md: 240 },
          flexShrink: { md: 0 },
          display: { xs: 'none', md: 'block' }
        }}
        aria-label="mailbox folders"
      >
        <StudentSidebar 
          open={!isMobile || mobileOpen} 
          onClose={() => setMobileOpen(false)}
        />
      </Box>

      {/* Mobile Sidebar */}
      <Box
        component="nav"
        sx={{
          width: 240,
          flexShrink: 0,
          position: 'fixed',
          left: 0,
          top: 0,
          height: '100vh',
          zIndex: (theme) => theme.zIndex.drawer + 2,
          display: { xs: 'block', md: 'none' },
          transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.3s ease-in-out',
        }}
      >
        <StudentSidebar 
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />
      </Box>

      {/* Overlay for mobile when sidebar is open */}
      {mobileOpen && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: (theme) => theme.zIndex.drawer + 1,
            display: { xs: 'block', md: 'none' }
          }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Content */}
      <MainContent open={mobileOpen}>
        <Box
          sx={{
            backgroundColor: 'white',
            borderRadius: 2,
            boxShadow: 1,
            p: 3,
            minHeight: 'calc(100vh - 100px)'
          }}
        >
          <Outlet />
        </Box>
      </MainContent>
    </Box>
  );
};

export default StudentLayout;