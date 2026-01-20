import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Box,
  Typography,
  Divider,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Videocam as VideoIcon,
  BarChart as StatsIcon,
  Warning as AlertIcon,
  Settings as SettingsIcon,
  Security,
} from '@mui/icons-material';
import { useWebSocket } from '../hooks/useWebSocket';
import { useThemeStore } from '../store/themeStore';
import ThemeToggle from './ThemeToggle';

const drawerWidth = 280;

const Navigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { connected } = useWebSocket();
  const { mode } = useThemeStore();

  const menuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/' },
    { text: 'Video Feed', icon: <VideoIcon />, path: '/video' },
    { text: 'Statistics', icon: <StatsIcon />, path: '/statistics' },
    { text: 'Alerts', icon: <AlertIcon />, path: '/alerts' },
    { text: 'Settings', icon: <SettingsIcon />, path: '/settings' },
  ];

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          background: mode === 'dark' 
            ? 'linear-gradient(180deg, #0a1929 0%, #1e293b 100%)'
            : 'linear-gradient(180deg, #f5f7fa 0%, #e4e8f0 100%)',
          borderRight: mode === 'dark' 
            ? '1px solid rgba(255, 255, 255, 0.1)'
            : '1px solid rgba(0, 0, 0, 0.1)',
          transition: 'all 0.3s ease',
        },
      }}
    >
      
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <IconButton 
            color="primary" 
            sx={{ mr: 2 }}
          >
            <Security />
          </IconButton>
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 700,
              color: mode === 'dark' ? 'white' : '#1a237e',
            }}
          >
            Toll Revenue System
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Chip
            label={connected ? 'Connected' : 'Disconnected'}
            color={connected ? 'success' : 'error'}
            size="small"
            sx={{
              fontWeight: 500,
            }}
          />
          <ThemeToggle />
        </Box>
      </Box>

      <Divider sx={{ 
        borderColor: mode === 'dark' 
          ? 'rgba(255, 255, 255, 0.1)' 
          : 'rgba(0, 0, 0, 0.1)' 
      }} />

      <List sx={{ p: 2 }}>
        {menuItems.map((item) => (
          <ListItem
            key={item.text}
            button
            onClick={() => navigate(item.path)}
            sx={{
              mb: 1,
              borderRadius: 2,
              backgroundColor: location.pathname === item.path 
                ? (mode === 'dark' 
                  ? 'rgba(0, 188, 212, 0.1)' 
                  : 'rgba(25, 118, 210, 0.1)')
                : 'transparent',
              border: location.pathname === item.path 
                ? (mode === 'dark'
                  ? '1px solid rgba(0, 188, 212, 0.3)'
                  : '1px solid rgba(25, 118, 210, 0.3)')
                : '1px solid transparent',
              '&:hover': {
                backgroundColor: mode === 'dark'
                  ? 'rgba(255, 255, 255, 0.05)'
                  : 'rgba(0, 0, 0, 0.05)',
                border: mode === 'dark'
                  ? '1px solid rgba(255, 255, 255, 0.1)'
                  : '1px solid rgba(0, 0, 0, 0.1)',
              },
              transition: 'all 0.2s ease',
            }}
          >
            <ListItemIcon 
              sx={{ 
                color: location.pathname === item.path 
                  ? (mode === 'dark' ? '#00bcd4' : '#1976d2')
                  : (mode === 'dark' ? 'inherit' : '#5a6c7d'),
                minWidth: 40 
              }}
            >
              {item.icon}
            </ListItemIcon>
            <ListItemText 
              primary={item.text}
              sx={{
                '& .MuiListItemText-primary': {
                  fontWeight: location.pathname === item.path ? 600 : 400,
                  color: location.pathname === item.path 
                    ? (mode === 'dark' ? '#00bcd4' : '#1976d2')
                    : (mode === 'dark' ? 'inherit' : '#2c3e50'),
                }
              }}
            />
          </ListItem>
        ))}
      </List>

      <Box sx={{ mt: 'auto', p: 3 }}>
        <Divider sx={{ 
          borderColor: mode === 'dark' 
            ? 'rgba(255, 255, 255, 0.1)' 
            : 'rgba(0, 0, 0, 0.1)',
          mb: 2 
        }} />
        <Typography 
          variant="caption" 
          sx={{ 
            color: mode === 'dark' 
              ? 'rgba(255, 255, 255, 0.5)' 
              : 'rgba(0, 0, 0, 0.5)',
            display: 'block',
            textAlign: 'center'
          }}
        >
          Version 1.0.0
        </Typography>
        <Typography 
          variant="caption" 
          sx={{ 
            color: mode === 'dark' 
              ? 'rgba(255, 255, 255, 0.3)' 
              : 'rgba(0, 0, 0, 0.3)',
            display: 'block',
            textAlign: 'center',
            mt: 0.5
          }}
        >
          © 2024 Toll Revenue System
        </Typography>
      </Box>
    </Drawer>
  );
};

export default Navigation;