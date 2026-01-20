import React, { useState, useEffect, useMemo } from 'react';
import {
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Box,
  LinearProgress,
  Chip,
  IconButton,
  Button,
  useTheme,
  alpha,
  Stack,
  Avatar,
  Tooltip,
} from '@mui/material';
import {
  AttachMoney,
  DirectionsCar,
  Warning,
  TrendingUp,
  Refresh,
  Download,
  Speed,
  Traffic,
  Timeline,
  BarChart,
  PieChart,
  Analytics,
} from '@mui/icons-material';
import {
  BarChart as RechartsBarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
} from 'recharts';
import { useWebSocket } from '../hooks/useWebSocket';
import { useStatsStore } from '../store/statsStore';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { format, subDays } from 'date-fns';
import { motion } from 'framer-motion';

const Dashboard = () => {
  const theme = useTheme();
  const { connected, liveStats } = useWebSocket();
  const stats = useStatsStore((state) => state);
  const [timeRange, setTimeRange] = useState('24h');
  
  const { data: statistics, refetch, isLoading } = useQuery({
    queryKey: ['statistics'],
    queryFn: api.getStatistics,
    refetchInterval: 10000, // Increased to 10 seconds to prevent rapid updates
  });

  const resetMutation = useMutation({
    mutationFn: api.resetCounters,
    onSuccess: () => {
      stats.resetStats();
      refetch();
    },
  });

  // Vehicle data for charts - memoized to prevent unnecessary recalculations
  const vehicleData = useMemo(() => [
    { name: 'Car', value: stats.vehicleCounts.car || 0, color: theme.palette.primary.main },
    { name: 'Truck', value: stats.vehicleCounts.truck || 0, color: theme.palette.secondary.main },
    { name: 'Bus', value: stats.vehicleCounts.bus || 0, color: theme.palette.warning.main },
    { name: 'Motorcycle', value: stats.vehicleCounts.motorcycle || 0, color: theme.palette.info.main },
    { name: 'Bicycle', value: stats.vehicleCounts.bicycle || 0, color: theme.palette.success.main },
  ].filter(item => item.value > 0), [stats.vehicleCounts, theme]);

  const totalVehicles = useMemo(() => stats.getTotalVehicles(), [stats]);
  const anomalyStats = useMemo(() => stats.getAnomalyStats(), [stats]);
  const lanePerformance = useMemo(() => stats.getLanePerformance(), [stats]);

  // Revenue trend data (mock for demo) - memoized
  const revenueTrendData = useMemo(() => 
    Array.from({ length: 12 }, (_, i) => ({
      hour: `${i * 2}:00`,
      revenue: Math.floor(Math.random() * 5000) + 1000,
      vehicles: Math.floor(Math.random() * 50) + 10,
    })), []);

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset all counters?')) {
      resetMutation.mutate();
    }
  };

  // Card animation variants
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <Box className="dashboard">
      {/* Header */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        mb: 3 
      }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 0.5 }}>
            Dashboard Overview
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip 
              label={connected ? 'Connected' : 'Disconnected'} 
              color={connected ? 'success' : 'error'} 
              size="small" 
              variant="outlined"
            />
            <Typography variant="body2" color="text.secondary">
              {format(new Date(), 'HH:mm:ss')}
            </Typography>
          </Box>
        </Box>
        
        <Stack direction="row" spacing={1}>
          <Tooltip title="Refresh Data">
            <IconButton onClick={() => refetch()} disabled={isLoading}>
              <Refresh />
            </IconButton>
          </Tooltip>
          <Tooltip title="Reset Counters">
            <IconButton 
              onClick={handleReset} 
              disabled={resetMutation.isPending}
              color="error"
            >
              <Refresh />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
      
      {/* Stats Cards - Using Grid v2 */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.3 }}
          >
            <Card sx={{ 
              background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
              color: 'white',
              height: '100%',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '4px',
                background: alpha(theme.palette.primary.light, 0.5),
              }
            }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="h2" sx={{ fontWeight: 700, mb: 1 }}>
                      ₹{stats.totalRevenue.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Total Revenue
                    </Typography>
                  </Box>
                  <Avatar sx={{ 
                    bgcolor: alpha('#ffffff', 0.2),
                    width: 48,
                    height: 48
                  }}>
                    <AttachMoney sx={{ fontSize: 24 }} />
                  </Avatar>
                </Box>
                <Box sx={{ mt: 2 }}>
                  <LinearProgress 
                    variant="determinate" 
                    value={100}
                    sx={{ 
                      height: 6, 
                      borderRadius: 3,
                      bgcolor: alpha('#ffffff', 0.2)
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
        
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <Card sx={{ 
              background: `linear-gradient(135deg, ${theme.palette.success.dark} 0%, ${theme.palette.success.main} 100%)`,
              color: 'white',
              height: '100%',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '4px',
                background: alpha(theme.palette.success.light, 0.5),
              }
            }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="h2" sx={{ fontWeight: 700, mb: 1 }}>
                      {totalVehicles.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Total Vehicles
                    </Typography>
                  </Box>
                  <Avatar sx={{ 
                    bgcolor: alpha('#ffffff', 0.2),
                    width: 48,
                    height: 48
                  }}>
                    <DirectionsCar sx={{ fontSize: 24 }} />
                  </Avatar>
                </Box>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" sx={{ opacity: 0.8 }}>
                    Today: {totalVehicles}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
        
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.3, delay: 0.2 }}
          >
            <Card sx={{ 
              background: `linear-gradient(135deg, ${theme.palette.warning.dark} 0%, ${theme.palette.warning.main} 100%)`,
              color: 'white',
              height: '100%',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '4px',
                background: alpha(theme.palette.warning.light, 0.5),
              }
            }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="h2" sx={{ fontWeight: 700, mb: 1 }}>
                      {anomalyStats.total}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Anomalies Detected
                    </Typography>
                  </Box>
                  <Avatar sx={{ 
                    bgcolor: alpha('#ffffff', 0.2),
                    width: 48,
                    height: 48
                  }}>
                    <Warning sx={{ fontSize: 24 }} />
                  </Avatar>
                </Box>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" sx={{ opacity: 0.8 }}>
                    {anomalyStats.resolved} resolved • {anomalyStats.unresolved} active
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
        
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.3, delay: 0.3 }}
          >
            <Card sx={{ 
              background: `linear-gradient(135deg, ${theme.palette.info.dark} 0%, ${theme.palette.info.main} 100%)`,
              color: 'white',
              height: '100%',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '4px',
                background: alpha(theme.palette.info.light, 0.5),
              }
            }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="h2" sx={{ fontWeight: 700, mb: 1 }}>
                      {stats.processingStats.fps.toFixed(1)}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Processing FPS
                    </Typography>
                  </Box>
                  <Avatar sx={{ 
                    bgcolor: alpha('#ffffff', 0.2),
                    width: 48,
                    height: 48
                  }}>
                    <Speed sx={{ fontSize: 24 }} />
                  </Avatar>
                </Box>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" sx={{ opacity: 0.8 }}>
                    Active vehicles: {stats.activeVehicles}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      </Grid>
      
      {/* Charts Section */}
      <Grid container spacing={3}>
        {/* Revenue Trend Chart */}
        <Grid size={{ xs: 12, md: 8 }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Revenue Trend (Last 24 Hours)
                </Typography>
                <Chip
                  icon={<Timeline />}
                  label="Live"
                  size="small"
                  color="success"
                />
              </Box>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={revenueTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={alpha(theme.palette.divider, 0.5)} />
                  <XAxis 
                    dataKey="hour" 
                    stroke={theme.palette.text.secondary}
                  />
                  <YAxis stroke={theme.palette.text.secondary} />
                  <RechartsTooltip 
                    contentStyle={{
                      backgroundColor: theme.palette.background.paper,
                      borderColor: theme.palette.divider,
                      borderRadius: 8,
                    }}
                    formatter={(value) => [`₹${value.toLocaleString()}`, 'Revenue']}
                  />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke={theme.palette.primary.main} 
                    fill={alpha(theme.palette.primary.main, 0.1)}
                    strokeWidth={2}
                    name="Revenue"
                  />
                  <Area 
                    type="monotone" 
                    dataKey="vehicles" 
                    stroke={theme.palette.secondary.main} 
                    fill={alpha(theme.palette.secondary.main, 0.1)}
                    strokeWidth={2}
                    name="Vehicles"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Paper>
          </motion.div>
        </Grid>
        
        {/* Vehicle Distribution Pie Chart */}
        <Grid size={{ xs: 12, md: 4 }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                Vehicle Distribution
              </Typography>
              {vehicleData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={vehicleData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {vehicleData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      formatter={(value) => [value, 'Vehicles']}
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography color="text.secondary">
                    No vehicle data available
                  </Typography>
                </Box>
              )}
            </Paper>
          </motion.div>
        </Grid>
        
        {/* Lane Performance */}
        <Grid size={{ xs: 12 }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            <Paper sx={{ p: 3, borderRadius: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                Lane Performance
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <RechartsBarChart data={lanePerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke={alpha(theme.palette.divider, 0.5)} />
                  <XAxis 
                    dataKey="lane" 
                    stroke={theme.palette.text.secondary}
                  />
                  <YAxis 
                    stroke={theme.palette.text.secondary}
                    yAxisId="left"
                  />
                  <YAxis 
                    stroke={theme.palette.text.secondary}
                    yAxisId="right"
                    orientation="right"
                  />
                  <RechartsTooltip 
                    contentStyle={{
                      backgroundColor: theme.palette.background.paper,
                      borderColor: theme.palette.divider,
                      borderRadius: 8,
                    }}
                    formatter={(value, name) => {
                      if (name === 'revenue') return [`₹${value.toLocaleString()}`, 'Revenue'];
                      return [value, name];
                    }}
                  />
                  <Legend />
                  <Bar 
                    yAxisId="left"
                    dataKey="count" 
                    name="Vehicle Count" 
                    fill={theme.palette.primary.main}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar 
                    yAxisId="right"
                    dataKey="revenue" 
                    name="Revenue" 
                    fill={theme.palette.secondary.main}
                    radius={[4, 4, 0, 0]}
                  />
                </RechartsBarChart>
              </ResponsiveContainer>
            </Paper>
          </motion.div>
        </Grid>
      </Grid>

      {/* Quick Stats Footer */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>
          Quick Statistics
        </Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 6, sm: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h4" color="primary" gutterBottom>
                  {totalVehicles.toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Vehicles
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h4" color="secondary" gutterBottom>
                  ₹{stats.totalRevenue.toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Revenue
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h4" color="success" gutterBottom>
                  {anomalyStats.total}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Anomalies
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h4" color="warning" gutterBottom>
                  {Object.keys(stats.laneStats).length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Active Lanes
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
};

export default Dashboard;