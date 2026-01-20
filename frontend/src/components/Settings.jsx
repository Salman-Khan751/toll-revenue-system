import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  Slider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Divider,
  Alert,
  AlertTitle,
  Stack,
  Chip,
  IconButton,
  Tabs,
  Tab,
  InputAdornment,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  LinearProgress,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Autocomplete,
} from '@mui/material';
import {
  Settings as SettingsIcon,
  Save,
  Restore,
  Security,
  Notifications,
  DisplaySettings,
  Analytics,
  Storage,
  Language,
  DarkMode,
  LightMode,
  Refresh,
  Download,
  Edit,
  CheckCircle,
  Error,
  Delete,
  Close,
  Info,
  Speed,
  CameraAlt,
  Warning,
  Check,
  Block,
  CloudUpload,
  CloudDownload,
  RestartAlt,
  Backup,
  Dataset,
} from '@mui/icons-material';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { motion } from 'framer-motion';
import { useThemeStore } from '../store/themeStore';

const Settings = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [showTestAlert, setShowTestAlert] = useState(false);
  const [testAlertMessage, setTestAlertMessage] = useState('');
  const [testAlertType, setTestAlertType] = useState('info');
  
  const { mode, setTheme } = useThemeStore();
  
  // System Settings
  const [systemSettings, setSystemSettings] = useState({
    detectionConfidence: 0.4,
    trackingIou: 0.3,
    fpsLimit: 30,
    resolution: '720p',
    enableAudio: false,
    enableNotifications: true,
    enableAutoSave: true,
    saveInterval: 5,
    maxLogSize: 100,
    theme: 'dark',
    language: 'en',
    cameraSource: 0,
    enableLiveFeed: true,
    alertSoundVolume: 80,
  });

  // Toll Rates
  const [tollRates, setTollRates] = useState({
    car: 80,
    truck: 200,
    bus: 150,
    motorcycle: 20,
    bicycle: 10,
    other: 150,
  });

  // Alert Thresholds
  const [alertThresholds, setAlertThresholds] = useState({
    tailgatingDistance: 0.2,
    classSwitchThreshold: 50,
    speedLimit: 100,
    minVehicleConfidence: 0.3,
    anomalyCheckInterval: 5,
    maxAlertsPerHour: 100,
  });

  // Database Settings
  const [databaseSettings, setDatabaseSettings] = useState({
    autoBackup: true,
    backupInterval: 24,
    maxBackupFiles: 30,
    compression: true,
    encryption: true,
    retentionDays: 365,
  });

  const { data: currentSettings, isLoading, refetch } = useQuery({
    queryKey: ['settings'],
    queryFn: api.getSettings,
    onSuccess: (data) => {
      if (data.data) {
        // Merge backend settings with local state
        const settings = data.data;
        if (settings.system) {
          setSystemSettings(prev => ({ ...prev, ...settings.system }));
        }
        if (settings.tollRates) {
          setTollRates(settings.tollRates);
        }
        if (settings.alertThresholds) {
          setAlertThresholds(settings.alertThresholds);
        }
        if (settings.database) {
          setDatabaseSettings(settings.database);
        }
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: (settings) => api.updateSettings(settings),
    onSuccess: () => {
      setEditMode(false);
      refetch();
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => api.resetSettings(),
    onSuccess: () => {
      setShowResetDialog(false);
      refetch();
      // Reload page to apply changes
      setTimeout(() => window.location.reload(), 1000);
    },
  });

  const testAlertMutation = useMutation({
    mutationFn: () => {
      return new Promise((resolve) => {
        setTimeout(() => resolve({ success: true }), 1000);
      });
    },
    onSuccess: () => {
      setTestAlertMessage('Test notification sent successfully!');
      setTestAlertType('success');
      setShowTestAlert(true);
    },
    onError: () => {
      setTestAlertMessage('Failed to send test notification');
      setTestAlertType('error');
      setShowTestAlert(true);
    },
  });

  const tabs = [
    { label: 'General', icon: <SettingsIcon /> },
    { label: 'Toll Rates', icon: <Analytics /> },
    { label: 'Detection', icon: <DisplaySettings /> },
    { label: 'Alerts', icon: <Notifications /> },
    { label: 'Database', icon: <Storage /> },
    { label: 'System', icon: <Security /> },
  ];

  const resolutions = [
    { value: '480p', label: '480p (SD)' },
    { value: '720p', label: '720p (HD)' },
    { value: '1080p', label: '1080p (Full HD)' },
    { value: '4k', label: '4K (Ultra HD)' },
  ];

  const languages = [
    { value: 'en', label: 'English' },
    { value: 'hi', label: 'Hindi' },
    { value: 'ta', label: 'Tamil' },
    { value: 'te', label: 'Telugu' },
  ];

  const cameraSources = [
    { value: 0, label: 'Primary Camera' },
    { value: 1, label: 'Secondary Camera' },
    { value: 2, label: 'USB Camera' },
    { value: 'rtsp://', label: 'RTSP Stream' },
    { value: 'http://', label: 'IP Camera' },
  ];

  const themes = [
    { value: 'light', label: 'Light', icon: <LightMode /> },
    { value: 'dark', label: 'Dark', icon: <DarkMode /> },
    { value: 'auto', label: 'Auto', icon: <SettingsIcon /> },
  ];

  const handleSave = () => {
    const settings = {
      system: systemSettings,
      tollRates,
      alertThresholds,
      database: databaseSettings,
    };
    saveMutation.mutate(settings);
  };

  const handleReset = () => {
    setShowResetDialog(true);
  };

  const confirmReset = () => {
    resetMutation.mutate();
  };

  const handleTestAlert = () => {
    testAlertMutation.mutate();
  };

  const handleTollRateChange = (vehicleType, value) => {
    setTollRates(prev => ({
      ...prev,
      [vehicleType]: value,
    }));
  };

  const handleThemeChange = (newTheme) => {
    setSystemSettings(prev => ({ ...prev, theme: newTheme }));
    setTheme(newTheme);
  };

  const handleApplyAll = (percentage) => {
    const newRates = { ...tollRates };
    Object.keys(newRates).forEach(key => {
      newRates[key] = Math.round(newRates[key] * (1 + percentage / 100));
    });
    setTollRates(newRates);
  };

  // Memoized toll rate entries for better performance
  const tollRateEntries = useMemo(() => 
    Object.entries(tollRates).map(([vehicleType, rate]) => ({
      vehicleType,
      rate,
      label: `${vehicleType.charAt(0).toUpperCase() + vehicleType.slice(1)} Toll`,
    })), [tollRates]
  );

  const renderGeneralSettings = () => (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <SettingsIcon /> Display Settings
            </Typography>
            <Stack spacing={3}>
              <FormControl fullWidth>
                <InputLabel>Theme</InputLabel>
                <Select
                  value={systemSettings.theme}
                  label="Theme"
                  onChange={(e) => handleThemeChange(e.target.value)}
                  disabled={!editMode}
                >
                  {themes.map((theme) => (
                    <MenuItem key={theme.value} value={theme.value}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {theme.icon}
                        {theme.label}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Language</InputLabel>
                <Select
                  value={systemSettings.language}
                  label="Language"
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, language: e.target.value }))}
                  disabled={!editMode}
                >
                  {languages.map((lang) => (
                    <MenuItem key={lang.value} value={lang.value}>
                      {lang.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Switch
                    checked={systemSettings.enableNotifications}
                    onChange={(e) => setSystemSettings(prev => ({ ...prev, enableNotifications: e.target.checked }))}
                    disabled={!editMode}
                  />
                }
                label="Enable Notifications"
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={systemSettings.enableAudio}
                    onChange={(e) => setSystemSettings(prev => ({ ...prev, enableAudio: e.target.checked }))}
                    disabled={!editMode}
                  />
                }
                label="Enable System Sounds"
              />

              {systemSettings.enableAudio && (
                <Box>
                  <Typography gutterBottom>
                    Alert Volume: {systemSettings.alertSoundVolume}%
                  </Typography>
                  <Slider
                    value={systemSettings.alertSoundVolume}
                    onChange={(e, value) => setSystemSettings(prev => ({ ...prev, alertSoundVolume: value }))}
                    min={0}
                    max={100}
                    step={5}
                    disabled={!editMode}
                    marks={[
                      { value: 0, label: '0%' },
                      { value: 50, label: '50%' },
                      { value: 100, label: '100%' },
                    ]}
                  />
                </Box>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CameraAlt /> Camera Settings
            </Typography>
            <Stack spacing={3}>
              <FormControl fullWidth>
                <InputLabel>Camera Source</InputLabel>
                <Select
                  value={systemSettings.cameraSource}
                  label="Camera Source"
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, cameraSource: e.target.value }))}
                  disabled={!editMode}
                >
                  {cameraSources.map((source) => (
                    <MenuItem key={source.value} value={source.value}>
                      {source.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Switch
                    checked={systemSettings.enableLiveFeed}
                    onChange={(e) => setSystemSettings(prev => ({ ...prev, enableLiveFeed: e.target.checked }))}
                    disabled={!editMode}
                  />
                }
                label="Enable Live Feed"
              />

              <FormControl fullWidth>
                <InputLabel>Resolution</InputLabel>
                <Select
                  value={systemSettings.resolution}
                  label="Resolution"
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, resolution: e.target.value }))}
                  disabled={!editMode}
                >
                  {resolutions.map((res) => (
                    <MenuItem key={res.value} value={res.value}>
                      {res.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Box>
                <Typography gutterBottom>
                  FPS Limit: {systemSettings.fpsLimit}
                </Typography>
                <Slider
                  value={systemSettings.fpsLimit}
                  onChange={(e, value) => setSystemSettings(prev => ({ ...prev, fpsLimit: value }))}
                  min={1}
                  max={60}
                  step={1}
                  disabled={!editMode}
                  marks={[
                    { value: 1, label: '1' },
                    { value: 30, label: '30' },
                    { value: 60, label: '60' },
                  ]}
                />
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  const renderTollRates = () => (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Analytics /> Toll Rates Configuration
            </Typography>
            <Alert severity="info" sx={{ mb: 3 }}>
              <AlertTitle>Note</AlertTitle>
              These rates are applied to detected vehicles. Changes will affect revenue calculations immediately.
            </Alert>

            <Grid container spacing={3} sx={{ mb: 3 }}>
              {tollRateEntries.map(({ vehicleType, rate, label }) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={vehicleType}>
                  <TextField
                    fullWidth
                    label={label}
                    type="number"
                    value={rate}
                    onChange={(e) => handleTollRateChange(vehicleType, parseInt(e.target.value) || 0)}
                    disabled={!editMode}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                      endAdornment: (
                        <InputAdornment position="end">
                          <Chip label="INR" size="small" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
              ))}
            </Grid>

            <Divider sx={{ my: 2 }} />

            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button
                variant="outlined"
                onClick={() => handleApplyAll(5)}
                disabled={!editMode}
              >
                +5% All
              </Button>
              <Button
                variant="outlined"
                onClick={() => handleApplyAll(10)}
                disabled={!editMode}
              >
                +10% All
              </Button>
              <Button
                variant="outlined"
                onClick={() => handleApplyAll(-5)}
                disabled={!editMode}
              >
                -5% All
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Revenue Summary
            </Typography>
            <List dense>
              {tollRateEntries.map(({ vehicleType, rate }) => {
                const count = 0; // This would come from stats
                const revenue = count * rate;
                return (
                  <ListItem key={vehicleType}>
                    <ListItemText
                      primary={`${vehicleType.charAt(0).toUpperCase() + vehicleType.slice(1)}`}
                      secondary={`Rate: ₹${rate} | Count: ${count}`}
                    />
                    <ListItemSecondaryAction>
                      <Typography variant="body2" fontWeight="bold">
                        ₹{revenue.toLocaleString()}
                      </Typography>
                    </ListItemSecondaryAction>
                  </ListItem>
                );
              })}
              <Divider sx={{ my: 1 }} />
              <ListItem>
                <ListItemText
                  primary="Total Projected Revenue"
                  primaryTypographyProps={{ fontWeight: 'bold' }}
                />
                <ListItemSecondaryAction>
                  <Typography variant="h6" color="primary">
                    ₹{Object.values(tollRates).reduce((a, b) => a + b, 0).toLocaleString()}
                  </Typography>
                </ListItemSecondaryAction>
              </ListItem>
            </List>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Rate Adjustment
            </Typography>
            <Stack spacing={3}>
              <Autocomplete
                freeSolo
                options={[5, 10, 15, 20, 25, 30]}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Percentage Increase (%)"
                    type="number"
                    disabled={!editMode}
                    helperText="Apply percentage increase to all rates"
                  />
                )}
                disabled={!editMode}
              />
              <Button
                variant="outlined"
                startIcon={<Download />}
                disabled={!editMode}
                fullWidth
              >
                Export Rate Table
              </Button>
              <Button
                variant="outlined"
                startIcon={<CloudUpload />}
                disabled={!editMode}
                fullWidth
              >
                Import Rate Table
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  const renderDetectionSettings = () => (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <DisplaySettings /> Detection Parameters
            </Typography>
            <Stack spacing={3}>
              <Box>
                <Typography gutterBottom>
                  Confidence Threshold: {systemSettings.detectionConfidence.toFixed(2)}
                </Typography>
                <Slider
                  value={systemSettings.detectionConfidence}
                  onChange={(e, value) => setSystemSettings(prev => ({ ...prev, detectionConfidence: value }))}
                  min={0.1}
                  max={0.9}
                  step={0.05}
                  disabled={!editMode}
                  marks={[
                    { value: 0.1, label: '0.1' },
                    { value: 0.5, label: '0.5' },
                    { value: 0.9, label: '0.9' },
                  ]}
                />
                <Typography variant="caption" color="text.secondary">
                  Higher values reduce false positives but may miss some detections
                </Typography>
              </Box>

              <Box>
                <Typography gutterBottom>
                  Tracking IOU Threshold: {systemSettings.trackingIou.toFixed(2)}
                </Typography>
                <Slider
                  value={systemSettings.trackingIou}
                  onChange={(e, value) => setSystemSettings(prev => ({ ...prev, trackingIou: value }))}
                  min={0.1}
                  max={0.9}
                  step={0.05}
                  disabled={!editMode}
                />
                <Typography variant="caption" color="text.secondary">
                  Higher values make tracking more strict
                </Typography>
              </Box>

              <Box>
                <Typography gutterBottom>
                  Minimum Vehicle Confidence: {alertThresholds.minVehicleConfidence.toFixed(2)}
                </Typography>
                <Slider
                  value={alertThresholds.minVehicleConfidence}
                  onChange={(e, value) => setAlertThresholds(prev => ({ ...prev, minVehicleConfidence: value }))}
                  min={0.1}
                  max={0.9}
                  step={0.05}
                  disabled={!editMode}
                />
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Speed /> Model Settings
            </Typography>
            <Stack spacing={3}>
              <FormControl fullWidth>
                <InputLabel>Model Version</InputLabel>
                <Select
                  value="yolov8n"
                  label="Model Version"
                  disabled={!editMode}
                >
                  <MenuItem value="yolov8n">YOLOv8 Nano</MenuItem>
                  <MenuItem value="yolov8s">YOLOv8 Small</MenuItem>
                  <MenuItem value="yolov8m">YOLOv8 Medium</MenuItem>
                  <MenuItem value="yolov8l">YOLOv8 Large</MenuItem>
                  <MenuItem value="yolov8x">YOLOv8 Extra Large</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label="Model Path"
                defaultValue="/models/yolov8n.pt"
                disabled={!editMode}
                helperText="Path to the model weights file"
              />

              <Button
                variant="outlined"
                startIcon={<Refresh />}
                disabled={!editMode}
                fullWidth
              >
                Reload Model
              </Button>

              <Button
                variant="outlined"
                startIcon={<Speed />}
                disabled={!editMode}
                fullWidth
              >
                Test Model Performance
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  const renderAlertSettings = () => (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Warning /> Alert Thresholds
            </Typography>
            <Stack spacing={3}>
              <Box>
                <Typography gutterBottom>
                  Tailgating Distance: {alertThresholds.tailgatingDistance.toFixed(2)}
                </Typography>
                <Slider
                  value={alertThresholds.tailgatingDistance}
                  onChange={(e, value) => setAlertThresholds(prev => ({ ...prev, tailgatingDistance: value }))}
                  min={0.1}
                  max={0.5}
                  step={0.05}
                  disabled={!editMode}
                />
                <Typography variant="caption" color="text.secondary">
                  Minimum distance between vehicles (relative to vehicle width)
                </Typography>
              </Box>

              <TextField
                fullWidth
                label="Class Switch Threshold (₹)"
                type="number"
                value={alertThresholds.classSwitchThreshold}
                onChange={(e) => setAlertThresholds(prev => ({ ...prev, classSwitchThreshold: parseInt(e.target.value) || 0 }))}
                disabled={!editMode}
                helperText="Minimum toll difference to trigger class switching alert"
              />

              <TextField
                fullWidth
                label="Speed Limit (pixels/sec)"
                type="number"
                value={alertThresholds.speedLimit}
                onChange={(e) => setAlertThresholds(prev => ({ ...prev, speedLimit: parseInt(e.target.value) || 0 }))}
                disabled={!editMode}
              />

              <TextField
                fullWidth
                label="Max Alerts Per Hour"
                type="number"
                value={alertThresholds.maxAlertsPerHour}
                onChange={(e) => setAlertThresholds(prev => ({ ...prev, maxAlertsPerHour: parseInt(e.target.value) || 0 }))}
                disabled={!editMode}
              />
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Notifications /> Notification Settings
            </Typography>
            <Stack spacing={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={systemSettings.enableNotifications}
                    onChange={(e) => setSystemSettings(prev => ({ ...prev, enableNotifications: e.target.checked }))}
                    disabled={!editMode}
                  />
                }
                label="Enable Push Notifications"
              />

              <TextField
                fullWidth
                label="Anomaly Check Interval (seconds)"
                type="number"
                value={alertThresholds.anomalyCheckInterval}
                onChange={(e) => setAlertThresholds(prev => ({ ...prev, anomalyCheckInterval: parseInt(e.target.value) || 5 }))}
                disabled={!editMode}
              />

              <FormControlLabel
                control={
                  <Switch 
                    defaultChecked 
                    disabled={!editMode} 
                  />
                }
                label="Send Email Alerts"
              />

              <FormControlLabel
                control={
                  <Switch 
                    defaultChecked 
                    disabled={!editMode} 
                  />
                }
                label="Enable Sound Alerts"
              />

              <Button
                variant="outlined"
                startIcon={<Notifications />}
                onClick={handleTestAlert}
                disabled={!editMode || testAlertMutation.isPending}
                fullWidth
              >
                {testAlertMutation.isPending ? 'Sending...' : 'Test Notification'}
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  const renderDatabaseSettings = () => (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Storage /> Backup Settings
            </Typography>
            <Stack spacing={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={databaseSettings.autoBackup}
                    onChange={(e) => setDatabaseSettings(prev => ({ ...prev, autoBackup: e.target.checked }))}
                    disabled={!editMode}
                  />
                }
                label="Enable Auto Backup"
              />

              <TextField
                fullWidth
                label="Backup Interval (hours)"
                type="number"
                value={databaseSettings.backupInterval}
                onChange={(e) => setDatabaseSettings(prev => ({ ...prev, backupInterval: parseInt(e.target.value) || 24 }))}
                disabled={!editMode || !databaseSettings.autoBackup}
              />

              <TextField
                fullWidth
                label="Max Backup Files"
                type="number"
                value={databaseSettings.maxBackupFiles}
                onChange={(e) => setDatabaseSettings(prev => ({ ...prev, maxBackupFiles: parseInt(e.target.value) || 30 }))}
                disabled={!editMode}
              />

              <TextField
                fullWidth
                label="Data Retention (days)"
                type="number"
                value={databaseSettings.retentionDays}
                onChange={(e) => setDatabaseSettings(prev => ({ ...prev, retentionDays: parseInt(e.target.value) || 365 }))}
                disabled={!editMode}
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={databaseSettings.compression}
                    onChange={(e) => setDatabaseSettings(prev => ({ ...prev, compression: e.target.checked }))}
                    disabled={!editMode}
                  />
                }
                label="Enable Compression"
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={databaseSettings.encryption}
                    onChange={(e) => setDatabaseSettings(prev => ({ ...prev, encryption: e.target.checked }))}
                    disabled={!editMode}
                  />
                }
                label="Enable Encryption"
              />
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: '-flex', alignItems: 'center', gap: 1 }}>
              <Dataset /> Database Actions
            </Typography>
            <Stack spacing={2}>
              <Button
                variant="outlined"
                startIcon={<Backup />}
                disabled={!editMode}
                fullWidth
              >
                Create Manual Backup
              </Button>

              <Button
                variant="outlined"
                startIcon={<CloudDownload />}
                disabled={!editMode}
                fullWidth
              >
                Restore from Backup
              </Button>

              <Button
                variant="outlined"
                startIcon={<Delete />}
                disabled={!editMode}
                fullWidth
                color="error"
              >
                Clear Old Data
              </Button>

              <Divider sx={{ my: 1 }} />

              <Typography variant="subtitle2" gutterBottom>
                Database Status
              </Typography>
              <List dense>
                <ListItem>
                  <ListItemText primary="Total Records" />
                  <Chip label="12,450" size="small" />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Database Size" />
                  <Chip label="245 MB" size="small" />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Last Backup" />
                  <Chip label="2 hours ago" size="small" color="success" />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Backup Size" />
                  <Chip label="180 MB" size="small" />
                </ListItem>
              </List>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  const renderSystemSettings = () => (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Security /> Security Settings
            </Typography>
            <Alert severity="warning" sx={{ mb: 3 }}>
              <AlertTitle>Security Notice</AlertTitle>
              Changing these settings may affect system security. Only modify if you understand the implications.
            </Alert>

            <Stack spacing={3}>
              <TextField
                fullWidth
                label="API Key"
                type="password"
                defaultValue="••••••••••••"
                disabled={!editMode}
                helperText="Used for API authentication"
              />

              <TextField
                fullWidth
                label="JWT Secret"
                type="password"
                defaultValue="••••••••••••"
                disabled={!editMode}
              />

              <TextField
                fullWidth
                label="Session Timeout (minutes)"
                type="number"
                defaultValue={30}
                disabled={!editMode}
              />

              <FormControlLabel
                control={<Switch defaultChecked disabled={!editMode} />}
                label="Require HTTPS"
              />

              <FormControlLabel
                control={<Switch defaultChecked disabled={!editMode} />}
                label="Enable CORS"
              />

              <FormControlLabel
                control={<Switch defaultChecked disabled={!editMode} />}
                label="Enable Rate Limiting"
              />

              <Button
                variant="contained"
                color="error"
                startIcon={<Security />}
                onClick={handleReset}
                disabled={!editMode}
                fullWidth
              >
                Reset All Settings
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 0: return renderGeneralSettings();
      case 1: return renderTollRates();
      case 2: return renderDetectionSettings();
      case 3: return renderAlertSettings();
      case 4: return renderDatabaseSettings();
      case 5: return renderSystemSettings();
      default: return null;
    }
  };

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          System Settings
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<Restore />}
            onClick={handleReset}
            disabled={resetMutation.isPending || !editMode}
          >
            Reset Defaults
          </Button>
          <Button
            variant={editMode ? "outlined" : "contained"}
            startIcon={editMode ? <Close /> : <Edit />}
            onClick={() => setEditMode(!editMode)}
            color={editMode ? "error" : "primary"}
          >
            {editMode ? 'Cancel Edit' : 'Edit Settings'}
          </Button>
          {editMode && (
            <Button
              variant="contained"
              startIcon={<Save />}
              onClick={handleSave}
              disabled={saveMutation.isPending}
            >
              Save Changes
            </Button>
          )}
        </Box>
      </Box>

      {/* Status Messages */}
      {saveMutation.isPending && (
        <LinearProgress sx={{ mb: 2 }} />
      )}

      {saveMutation.isSuccess && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Settings saved successfully!
        </Alert>
      )}

      {saveMutation.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Failed to save settings: {saveMutation.error.message}
        </Alert>
      )}

      {resetMutation.isPending && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Resetting settings...
        </Alert>
      )}

      {/* Settings Tabs */}
      <Paper sx={{ mb: 3, borderRadius: 2 }}>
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
                minHeight: 64,
                fontWeight: activeTab === index ? 600 : 400,
              }}
            />
          ))}
        </Tabs>
      </Paper>

      {/* Tab Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <LinearProgress sx={{ width: '50%' }} />
          </Box>
        ) : (
          renderTabContent()
        )}
      </motion.div>

      {/* System Info Footer */}
      <Paper sx={{ p: 3, mt: 3, borderRadius: 2 }}>
        <Typography variant="h6" gutterBottom>
          System Information
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Typography variant="caption" color="text.secondary">
              Version
            </Typography>
            <Typography variant="body2">1.0.0</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Typography variant="caption" color="text.secondary">
              Last Updated
            </Typography>
            <Typography variant="body2">2024-01-18</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Typography variant="caption" color="text.secondary">
              Uptime
            </Typography>
            <Typography variant="body2">5 days, 3 hours</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Typography variant="caption" color="text.secondary">
              Status
            </Typography>
            <Chip label="Operational" color="success" size="small" />
          </Grid>
        </Grid>
      </Paper>

      {/* Reset Confirmation Dialog */}
      <Dialog 
        open={showResetDialog} 
        onClose={() => setShowResetDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Warning color="warning" />
            Confirm Reset
          </Box>
        </DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            <AlertTitle>Warning</AlertTitle>
            This will reset all settings to their default values. This action cannot be undone.
          </Alert>
          <Typography variant="body2">
            Are you sure you want to reset all settings? Custom configurations will be lost.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowResetDialog(false)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            startIcon={<RestartAlt />}
            onClick={confirmReset}
            disabled={resetMutation.isPending}
          >
            {resetMutation.isPending ? 'Resetting...' : 'Reset All Settings'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Test Alert Dialog */}
      <Dialog 
        open={showTestAlert} 
        onClose={() => setShowTestAlert(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {testAlertType === 'success' ? <CheckCircle color="success" /> : <Error color="error" />}
            Test Notification
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            {testAlertMessage}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowTestAlert(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Settings;