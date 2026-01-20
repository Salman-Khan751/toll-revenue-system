import React, { useState, useEffect } from 'react';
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
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  AlertTitle,
  Stack,
  Divider,
  Avatar,
  Badge,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Checkbox,
  alpha,
  FormControl,
  InputLabel,
  Select,
} from '@mui/material';
import {
  Warning,
  Notifications,
  CheckCircle,
  FilterList,
  Refresh,
  Delete,
  Visibility,
  MoreVert,
  TrendingUp,
  Security,
  PriorityHigh,
  Search,
  Download,
  Report,
  Speed,
  Traffic,
  DirectionsCar,
  Close,
} from '@mui/icons-material';
import { useStatsStore } from '../store/statsStore';
import { useQuery, useMutation } from '@tanstack/react-query';
import api from '../services/api';
import { format, parseISO, differenceInMinutes, formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '@mui/material/styles';

const Alerts = () => {
  const theme = useTheme();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedAlerts, setSelectedAlerts] = useState([]);
  const [anchorEl, setAnchorEl] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const stats = useStatsStore((state) => state);
  
  const { data: alertsData, isLoading, refetch } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => api.getAnomalies(),
  });

  const markResolvedMutation = useMutation({
    mutationFn: (alertId) => api.markAnomalyResolved(alertId, { notes: resolutionNotes }),
    onSuccess: () => {
      refetch();
      setDialogOpen(false);
      setResolutionNotes('');
    },
  });

  const alerts = alertsData?.data?.anomalies || stats.anomalies.map((anomaly, index) => ({
    id: anomaly.id || index + 1,
    type: anomaly.anomaly_type || 'unknown',
    priority: getPriorityForType(anomaly.anomaly_type),
    message: `Anomaly detected: ${anomaly.anomaly_type || 'Unknown'}`,
    vehicleId: anomaly.vehicle_id || `VH${1000 + index}`,
    lane: anomaly.lane || 'Unknown',
    timestamp: anomaly.timestamp || new Date().toISOString(),
    resolved: anomaly.resolved || false,
    details: anomaly.description || `Vehicle ${anomaly.vehicle_id || 'Unknown'} showed ${anomaly.anomaly_type || 'anomalous'} behavior`,
    confidence: anomaly.confidence || Math.random() * 30 + 70,
  }));

  const filteredAlerts = alerts.filter(alert => {
    if (search && !alert.message.toLowerCase().includes(search.toLowerCase()) && 
        !alert.vehicleId.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (filter === 'unresolved' && alert.resolved) return false;
    if (filter === 'resolved' && !alert.resolved) return false;
    if (priorityFilter !== 'all' && alert.priority !== priorityFilter) return false;
    if (typeFilter !== 'all' && alert.type !== typeFilter) return false;
    return true;
  });

  const getPriorityForType = (type) => {
    const priorityMap = {
      'class_switching': 'critical',
      'no_payment': 'critical',
      'tailgating': 'high',
      'speeding': 'medium',
      'lane_violation': 'medium',
      'system_error': 'high',
    };
    return priorityMap[type] || 'low';
  };

  const handleMenuClick = (event, alert) => {
    setAnchorEl(event.currentTarget);
    setSelectedAlert(alert);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedAlert(null);
  };

  const handleMarkResolved = () => {
    if (selectedAlert) {
      markResolvedMutation.mutate(selectedAlert.id);
    }
    handleMenuClose();
  };

  const handleAlertClick = (alert) => {
    setSelectedAlert(alert);
    setDialogOpen(true);
  };

  const handleSelectAll = () => {
    if (selectedAlerts.length === filteredAlerts.length) {
      setSelectedAlerts([]);
    } else {
      setSelectedAlerts(filteredAlerts.map(alert => alert.id));
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          Alert Management
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<FilterList />}
            onClick={() => setFilter('unresolved')}
          >
            Filters
          </Button>
          <Button
            variant="contained"
            startIcon={<Download />}
            onClick={() => {}}
          >
            Export
          </Button>
          <IconButton onClick={() => refetch()} disabled={isLoading}>
            <Refresh />
          </IconButton>
        </Box>
      </Box>

      {/* Stats Overview */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" color="error" gutterBottom>
                    {filteredAlerts.filter(a => a.priority === 'critical').length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Critical Alerts
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'error.main' }}>
                  <PriorityHigh />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" color="warning" gutterBottom>
                    {filteredAlerts.filter(a => a.priority === 'warning').length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Warning Alerts
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <Warning />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" color="success" gutterBottom>
                    {filteredAlerts.filter(a => a.resolved).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Resolved
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <CheckCircle />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" color="primary" gutterBottom>
                    {filteredAlerts.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Alerts
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  <Notifications />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search alerts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
              }}
            />
          </Grid>
          <Grid item xs={12} md={8}>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <ToggleButtonGroup
                value={filter}
                exclusive
                onChange={(e, newFilter) => newFilter && setFilter(newFilter)}
                size="small"
              >
                <ToggleButton value="all">
                  All Alerts
                </ToggleButton>
                <ToggleButton value="unresolved">
                  Unresolved
                </ToggleButton>
                <ToggleButton value="resolved">
                  Resolved
                </ToggleButton>
                <ToggleButton value="critical">
                  Critical
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Alert List */}
      <Paper sx={{ mb: 3 }}>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">
            Alerts ({filteredAlerts.length})
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              size="small"
              startIcon={<Delete />}
              onClick={() => {}}
              disabled={selectedAlerts.length === 0}
              color="error"
            >
              Delete ({selectedAlerts.length})
            </Button>
          </Box>
        </Box>

        {isLoading ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <LinearProgress sx={{ mb: 2 }} />
            <Typography color="text.secondary">Loading alerts...</Typography>
          </Box>
        ) : filteredAlerts.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <CheckCircle sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              No Alerts Found
            </Typography>
            <Typography color="text.secondary">
              {search ? 'Try changing your search criteria' : 'All alerts are resolved'}
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={selectedAlerts.length === filteredAlerts.length && filteredAlerts.length > 0}
                      indeterminate={selectedAlerts.length > 0 && selectedAlerts.length < filteredAlerts.length}
                      onChange={handleSelectAll}
                    />
                  </TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Message</TableCell>
                  <TableCell>Vehicle</TableCell>
                  <TableCell>Lane</TableCell>
                  <TableCell>Time</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <AnimatePresence>
                  {filteredAlerts.map((alert) => (
                    <motion.tr
                      key={alert.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onClick={() => handleAlertClick(alert)}
                      style={{ cursor: 'pointer' }}
                      hover
                    >
                      <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selectedAlerts.includes(alert.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedAlerts([...selectedAlerts, alert.id]);
                            } else {
                              setSelectedAlerts(selectedAlerts.filter(id => id !== alert.id));
                            }
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={alert.priority.toUpperCase()}
                          color={alert.priority === 'critical' ? 'error' : alert.priority === 'warning' ? 'warning' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={alert.type.replace('_', ' ').toUpperCase()}
                          color="primary"
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {alert.message}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {alert.details}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={alert.vehicleId} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell>{alert.lane}</TableCell>
                      <TableCell>
                        {format(parseISO(alert.timestamp), 'MMM dd, HH:mm')}
                        <Typography variant="caption" display="block" color="text.secondary">
                          {formatDistanceToNow(parseISO(alert.timestamp), { addSuffix: true })}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {alert.resolved ? (
                          <Chip
                            icon={<CheckCircle />}
                            label="Resolved"
                            color="success"
                            size="small"
                          />
                        ) : (
                          <Chip
                            icon={<Warning />}
                            label="Active"
                            color="error"
                            size="small"
                          />
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMenuClick(e, alert);
                          }}
                        >
                          <MoreVert />
                        </IconButton>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Alert Details Dialog */}
      <Dialog 
        open={dialogOpen} 
        onClose={() => setDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        {selectedAlert && (
          <>
            <DialogTitle>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Warning color="warning" />
                <Typography variant="h6">
                  Alert Details
                </Typography>
                <Chip
                  label={selectedAlert.priority.toUpperCase()}
                  color={selectedAlert.priority === 'critical' ? 'error' : 'warning'}
                  sx={{ ml: 'auto' }}
                />
                <IconButton onClick={() => setDialogOpen(false)} size="small">
                  <Close />
                </IconButton>
              </Box>
            </DialogTitle>
            <DialogContent>
              <Stack spacing={3}>
                <Alert 
                  severity={selectedAlert.priority === 'critical' ? 'error' : 'warning'}
                  sx={{ mb: 2 }}
                >
                  <AlertTitle>{selectedAlert.message}</AlertTitle>
                  {selectedAlert.details}
                </Alert>

                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        Alert Information
                      </Typography>
                      <Stack spacing={1}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Type:</Typography>
                          <Chip 
                            label={selectedAlert.type.replace('_', ' ').toUpperCase()}
                            color="primary"
                            size="small"
                          />
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Vehicle ID:</Typography>
                          <Typography variant="body2" fontWeight="bold">
                            {selectedAlert.vehicleId}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Lane:</Typography>
                          <Typography variant="body2">{selectedAlert.lane}</Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Timestamp:</Typography>
                          <Typography variant="body2">
                            {format(parseISO(selectedAlert.timestamp), 'PPpp')}
                          </Typography>
                        </Box>
                      </Stack>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        System Information
                      </Typography>
                      <Stack spacing={1}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Confidence:</Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1, maxWidth: '60%' }}>
                            <LinearProgress 
                              variant="determinate" 
                              value={selectedAlert.confidence}
                              sx={{ flex: 1 }}
                            />
                            <Typography variant="body2" sx={{ minWidth: 40 }}>
                              {selectedAlert.confidence?.toFixed(1) || 0}%
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Status:</Typography>
                          {selectedAlert.resolved ? (
                            <Chip label="Resolved" color="success" size="small" />
                          ) : (
                            <Chip label="Active" color="error" size="small" />
                          )}
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Duration:</Typography>
                          <Typography variant="body2">
                            {formatDistanceToNow(parseISO(selectedAlert.timestamp), { addSuffix: true })}
                          </Typography>
                        </Box>
                      </Stack>
                    </Paper>
                  </Grid>
                </Grid>

                {!selectedAlert.resolved && (
                  <TextField
                    multiline
                    rows={4}
                    fullWidth
                    label="Resolution Notes"
                    placeholder="Add notes about how this alert was resolved..."
                    variant="outlined"
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                  />
                )}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialogOpen(false)}>Close</Button>
              {!selectedAlert.resolved && (
                <Button
                  variant="contained"
                  startIcon={<CheckCircle />}
                  onClick={() => {
                    markResolvedMutation.mutate(selectedAlert.id);
                  }}
                  disabled={markResolvedMutation.isPending}
                >
                  Mark as Resolved
                </Button>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Context Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleMarkResolved} disabled={selectedAlert?.resolved}>
          <CheckCircle sx={{ mr: 1 }} />
          Mark as Resolved
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => {
          handleAlertClick(selectedAlert);
          handleMenuClose();
        }}>
          <Visibility sx={{ mr: 1 }} />
          View Details
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default Alerts;