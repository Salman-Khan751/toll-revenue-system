import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  IconButton,
  TextField,
  Tabs,
  Tab,
  LinearProgress,
  Tooltip,
  Avatar,
  Stack,
  Divider,
} from '@mui/material';
import {
  Timeline,
  TrendingUp,
  Download,
  FilterList,
  Refresh,
  CalendarToday,
  LocalAtm,
  DirectionsCar,
  Timeline as TimelineIcon,
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useStatsStore } from '../store/statsStore';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { format, subDays } from 'date-fns';
import { motion } from 'framer-motion';

const Statistics = () => {
  const [timeRange, setTimeRange] = useState('24h');
  const [chartType, setChartType] = useState('line');
  const [activeTab, setActiveTab] = useState(0);
  const [filter, setFilter] = useState('all');
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const stats = useStatsStore((state) => state);
  
  const { data: statistics, isLoading, refetch } = useQuery({
    queryKey: ['statistics'],
    queryFn: api.getStatistics,
    refetchInterval: 5000,
  });

  const timeRanges = [
    { value: '24h', label: 'Last 24 Hours' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: 'custom', label: 'Custom Range' },
  ];

  const chartTypes = [
    { value: 'line', label: 'Line Chart', icon: <TimelineIcon /> },
    { value: 'area', label: 'Area Chart', icon: <TrendingUp /> },
    { value: 'bar', label: 'Bar Chart', icon: <BarChartIcon /> },
    { value: 'pie', label: 'Pie Chart', icon: <PieChartIcon /> },
  ];

  const tabs = [
    { label: 'Revenue Analysis', icon: <LocalAtm /> },
    { label: 'Vehicle Analysis', icon: <DirectionsCar /> },
    { label: 'Lane Analysis', icon: <Timeline /> },
    { label: 'Anomaly Analysis', icon: <FilterList /> },
  ];

  // Process data for charts
  const revenueData = Array.from({ length: 24 }, (_, i) => ({
    hour: `${i}:00`,
    revenue: Math.floor(Math.random() * 5000) + 1000,
    vehicles: Math.floor(Math.random() * 50) + 10,
  }));

  const vehicleTypeData = Object.entries(stats.vehicleCounts).map(([type, count]) => ({
    type: type.charAt(0).toUpperCase() + type.slice(1),
    count,
    revenue: stats.getRevenueByVehicleType(type),
    percentage: (count / stats.getTotalVehicles()) * 100,
  })).filter(item => item.count > 0);

  const lanePerformanceData = stats.getLanePerformance();

  const anomalyTrendData = Array.from({ length: 7 }, (_, i) => ({
    date: format(subDays(new Date(), 6 - i), 'MMM dd'),
    anomalies: Math.floor(Math.random() * 20) + 5,
    resolved: Math.floor(Math.random() * 15) + 3,
  }));

  const handleRefresh = () => {
    refetch();
  };

  const renderChart = () => {
    const data = activeTab === 0 ? revenueData :
                 activeTab === 1 ? vehicleTypeData :
                 activeTab === 2 ? lanePerformanceData :
                 anomalyTrendData;

    switch (chartType) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey={activeTab === 0 ? 'hour' : activeTab === 3 ? 'date' : 'type'}
              />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              {activeTab === 0 ? (
                <>
                  <Line type="monotone" dataKey="revenue" stroke="#00bcd4" strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="vehicles" stroke="#ff4081" strokeWidth={2} dot={{ r: 4 }} />
                </>
              ) : activeTab === 1 ? (
                <Line type="monotone" dataKey="revenue" stroke="#00bcd4" strokeWidth={2} dot={{ r: 4 }} />
              ) : activeTab === 2 ? (
                <>
                  <Line type="monotone" dataKey="count" stroke="#00bcd4" strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="revenue" stroke="#ff4081" strokeWidth={2} dot={{ r: 4 }} />
                </>
              ) : (
                <>
                  <Line type="monotone" dataKey="anomalies" stroke="#f44336" strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="resolved" stroke="#4caf50" strokeWidth={2} dot={{ r: 4 }} />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        );

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={activeTab === 0 ? 'hour' : activeTab === 3 ? 'date' : 'type'} />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              <Area 
                type="monotone" 
                dataKey={activeTab === 0 ? 'revenue' : activeTab === 1 ? 'revenue' : activeTab === 2 ? 'count' : 'anomalies'}
                stroke={activeTab === 3 ? '#f44336' : '#00bcd4'} 
                fill={activeTab === 3 ? 'rgba(244, 67, 54, 0.1)' : 'rgba(0, 188, 212, 0.1)'}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        );

      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={activeTab === 0 ? 'hour' : activeTab === 3 ? 'date' : 'type'} />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              {activeTab === 0 ? (
                <>
                  <Bar dataKey="revenue" fill="#00bcd4" />
                  <Bar dataKey="vehicles" fill="#ff4081" />
                </>
              ) : activeTab === 1 ? (
                <Bar dataKey="revenue" fill="#00bcd4" />
              ) : activeTab === 2 ? (
                <>
                  <Bar dataKey="count" fill="#00bcd4" />
                  <Bar dataKey="revenue" fill="#ff4081" />
                </>
              ) : (
                <>
                  <Bar dataKey="anomalies" fill="#f44336" />
                  <Bar dataKey="resolved" fill="#4caf50" />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
        );

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                outerRadius={150}
                fill="#8884d8"
                dataKey={activeTab === 0 ? 'revenue' : activeTab === 1 ? 'revenue' : activeTab === 2 ? 'revenue' : 'anomalies'}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={['#00bcd4', '#ff4081', '#4caf50', '#ff9800', '#9c27b0', '#2196f3'][index % 6]} />
                ))}
              </Pie>
              <RechartsTooltip />
            </PieChart>
          </ResponsiveContainer>
        );

      default:
        return null;
    }
  };

  const getTabContent = () => {
    switch (activeTab) {
      case 0:
        return (
          <>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Peak Revenue Hours
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Time</TableCell>
                          <TableCell align="right">Revenue</TableCell>
                          <TableCell align="right">Vehicles</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {revenueData.slice().sort((a, b) => b.revenue - a.revenue).slice(0, 5).map((hour, index) => (
                          <TableRow key={hour.hour}>
                            <TableCell>
                              <Chip 
                                label={`#${index + 1}`} 
                                size="small" 
                                color={index < 3 ? 'primary' : 'default'}
                                sx={{ mr: 1 }}
                              />
                              {hour.hour}
                            </TableCell>
                            <TableCell align="right">₹{hour.revenue.toLocaleString()}</TableCell>
                            <TableCell align="right">{hour.vehicles}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Revenue Summary
                  </Typography>
                  <Stack spacing={2}>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Total Revenue (24h)
                      </Typography>
                      <Typography variant="h4">
                        ₹{revenueData.reduce((sum, item) => sum + item.revenue, 0).toLocaleString()}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Average per Hour
                      </Typography>
                      <Typography variant="h5">
                        ₹{Math.round(revenueData.reduce((sum, item) => sum + item.revenue, 0) / revenueData.length).toLocaleString()}
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </>
        );

      case 1:
        return (
          <>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Vehicle Type Efficiency
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Vehicle Type</TableCell>
                          <TableCell align="right">Count</TableCell>
                          <TableCell align="right">Revenue</TableCell>
                          <TableCell align="right">Avg. Revenue</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {vehicleTypeData.map((item) => (
                          <TableRow key={item.type}>
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <Avatar sx={{ width: 24, height: 24, bgcolor: '#00bcd4', mr: 1 }}>
                                  {item.type.charAt(0)}
                                </Avatar>
                                {item.type}
                              </Box>
                            </TableCell>
                            <TableCell align="right">{item.count}</TableCell>
                            <TableCell align="right">₹{item.revenue.toLocaleString()}</TableCell>
                            <TableCell align="right">₹{Math.round(item.revenue / item.count || 0).toLocaleString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Vehicle Distribution
                  </Typography>
                  {vehicleTypeData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={vehicleTypeData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="count"
                        >
                          {vehicleTypeData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#00bcd4', '#ff4081', '#4caf50', '#ff9800'][index % 4]} />
                          ))}
                        </Pie>
                        <RechartsTooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <Box sx={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography color="text.secondary">No vehicle data</Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          Advanced Analytics
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<Download />}
            onClick={() => {}}
          >
            Export Data
          </Button>
          <IconButton onClick={handleRefresh} disabled={isLoading}>
            <Refresh />
          </IconButton>
        </Box>
      </Box>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          {tabs.map((tab, index) => (
            <Tab
              key={index}
              icon={tab.icon}
              iconPosition="start"
              label={tab.label}
              sx={{
                fontWeight: activeTab === index ? 600 : 400,
              }}
            />
          ))}
        </Tabs>
      </Paper>

      {/* Main Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Paper sx={{ p: 3, mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h6">
              {tabs[activeTab]?.label} Overview
            </Typography>
            <Chip
              icon={<CalendarToday />}
              label="Live Data"
              variant="outlined"
              color="success"
            />
          </Box>
          {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
              <LinearProgress sx={{ width: '50%' }} />
            </Box>
          ) : (
            renderChart()
          )}
        </Paper>
      </motion.div>

      {/* Additional Data */}
      <Grid container spacing={3}>
        {getTabContent()}
      </Grid>

      {/* Summary Stats */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>
          Quick Statistics
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={6} sm={3}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h4" color="primary" gutterBottom>
                  {stats.getTotalVehicles().toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Vehicles
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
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
          <Grid item xs={6} sm={3}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h4" color="success" gutterBottom>
                  {stats.anomalies.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Anomalies
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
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

export default Statistics;