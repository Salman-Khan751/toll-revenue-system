import React, { Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Box, CircularProgress, GlobalStyles } from '@mui/material';
import { SnackbarProvider } from 'notistack';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WebSocketProvider } from './hooks/useWebSocket';
import { useThemeStore } from './store/themeStore';
import Navigation from './components/Navigation';

// Lazy load components
const Dashboard = React.lazy(() => import('./components/Dashboard'));
const VideoFeed = React.lazy(() => import('./components/VideoFeed'));
const Statistics = React.lazy(() => import('./components/Statistics'));
const Alerts = React.lazy(() => import('./components/Alerts'));
const Settings = React.lazy(() => import('./components/Settings'));

// Create query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

// Define drawer width
const drawerWidth = 280;

// Loading fallback component
const LoadingFallback = () => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      bgcolor: 'background.default',
    }}
  >
    <CircularProgress />
  </Box>
);

// App component
function App() {
  const { mode } = useThemeStore();

  // Create theme based on mode
  const theme = createTheme({
    palette: {
      mode,
      primary: {
        main: mode === 'dark' ? '#00bcd4' : '#1976d2',
        light: mode === 'dark' ? '#4dabf5' : '#4791db',
        dark: mode === 'dark' ? '#005cb2' : '#115293',
      },
      secondary: {
        main: mode === 'dark' ? '#ff4081' : '#dc004e',
        light: mode === 'dark' ? '#ff79b0' : '#ff4081',
        dark: mode === 'dark' ? '#c60055' : '#9a0036',
      },
      background: {
        default: mode === 'dark' ? '#0a1929' : '#f5f7fa',
        paper: mode === 'dark' ? '#1e293b' : '#ffffff',
      },
      text: {
        primary: mode === 'dark' ? '#ffffff' : '#2c3e50',
        secondary: mode === 'dark' ? '#b0bec5' : '#5a6c7d',
      },
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h1: {
        fontSize: '2.5rem',
        fontWeight: 600,
      },
      h2: {
        fontSize: '2rem',
        fontWeight: 600,
      },
      h3: {
        fontSize: '1.75rem',
        fontWeight: 600,
      },
    },
    shape: {
      borderRadius: 12,
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 8,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            borderRadius: 16,
            boxShadow: mode === 'dark'
              ? '0 4px 20px rgba(0, 0, 0, 0.3)'
              : '0 4px 20px rgba(0, 0, 0, 0.08)',
            transition: 'all 0.3s ease',
            '&:hover': {
              boxShadow: mode === 'dark'
                ? '0 8px 30px rgba(0, 0, 0, 0.4)'
                : '0 8px 30px rgba(0, 0, 0, 0.12)',
              transform: 'translateY(-2px)',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
    },
  });

  // Global styles
  const globalStyles = {
    body: {
      transition: 'background-color 0.3s ease',
    },
    '::-webkit-scrollbar': {
      width: '10px',
    },
    '::-webkit-scrollbar-track': {
      background: mode === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : 'rgba(0, 0, 0, 0.05)',
      borderRadius: '5px',
    },
    '::-webkit-scrollbar-thumb': {
      background: mode === 'dark' 
        ? 'rgba(255, 255, 255, 0.1)' 
        : 'rgba(0, 0, 0, 0.1)',
      borderRadius: '5px',
    },
    '::-webkit-scrollbar-thumb:hover': {
      background: mode === 'dark' 
        ? 'rgba(255, 255, 255, 0.2)' 
        : 'rgba(0, 0, 0, 0.2)',
    },
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <GlobalStyles styles={globalStyles} />
        <SnackbarProvider 
          maxSnack={3}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'right',
          }}
          autoHideDuration={3000}
        >
          <WebSocketProvider>
            <Router>
              <Box sx={{ 
                display: 'flex', 
                minHeight: '100vh',
                bgcolor: 'background.default',
              }}>
                <Navigation />
                <Box 
                  component="main" 
                  sx={{ 
                    flexGrow: 1, 
                    p: { xs: 2, sm: 3 },
                    ml: { xs: 0, md: `${drawerWidth}px` },
                    width: { xs: '100%', md: `calc(100% - ${drawerWidth}px)` },
                    transition: 'all 0.3s ease',
                  }}
                >
                  <Suspense fallback={<LoadingFallback />}>
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/video" element={<VideoFeed />} />
                      <Route path="/statistics" element={<Statistics />} />
                      <Route path="/alerts" element={<Alerts />} />
                      <Route path="/settings" element={<Settings />} />
                    </Routes>
                  </Suspense>
                </Box>
              </Box>
            </Router>
          </WebSocketProvider>
        </SnackbarProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;