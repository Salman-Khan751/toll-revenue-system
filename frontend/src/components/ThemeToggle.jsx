import React from 'react';
import { 
  IconButton, 
  Tooltip, 
  useTheme, 
  alpha 
} from '@mui/material';
import { 
  DarkMode, 
  LightMode 
} from '@mui/icons-material';
import { useThemeStore } from '../store/themeStore';

const ThemeToggle = () => {
  const { mode, toggleTheme } = useThemeStore();
  const theme = useTheme();

  return (
    <Tooltip title={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}>
      <IconButton
        onClick={toggleTheme}
        sx={{
          width: 40,
          height: 40,
          backgroundColor: alpha(theme.palette.primary.main, 0.1),
          '&:hover': {
            backgroundColor: alpha(theme.palette.primary.main, 0.2),
          },
          transition: 'all 0.3s ease',
        }}
      >
        {mode === 'dark' ? (
          <LightMode sx={{ color: theme.palette.warning.main }} />
        ) : (
          <DarkMode sx={{ color: theme.palette.primary.main }} />
        )}
      </IconButton>
    </Tooltip>
  );
};

export default ThemeToggle;