import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Grid,
  Stack,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Slider,
  Tooltip,
  Alert,
  Divider,
  Avatar,
  Badge,
  useTheme,
  alpha,
} from '@mui/material';
import {
  PlayArrow,
  Pause,
  Stop,
  Upload,
  CameraAlt,
  ZoomIn,
  ZoomOut,
  Refresh,
  Download,
  Speed,
  Visibility,
  VisibilityOff,
  FlipCameraAndroid,
  Warning,
  CheckCircle,
} from '@mui/icons-material';
import { useWebSocket } from '../hooks/useWebSocket';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';

const VideoFeed = () => {
  const theme = useTheme();
  const [videoFile, setVideoFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [cameraSource, setCameraSource] = useState(0);
  const [showDetections, setShowDetections] = useState(true);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [detectionThreshold, setDetectionThreshold] = useState(0.4);
  const [videoSrc, setVideoSrc] = useState(null);
  
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const { connected, liveStats, detections, startLiveFeed, sendMessage } = useWebSocket();

  const uploadMutation = useMutation({
    mutationFn: (formData) => api.uploadVideo(formData),
    onSuccess: (data) => {
      setVideoFile(data.data);
      alert('Video uploaded successfully!');
    },
    onError: (error) => {
      alert(`Error uploading video: ${error.message}`);
    }
  });

  const processMutation = useMutation({
    mutationFn: (data) => api.processVideo(data),
    onSuccess: () => {
      setIsProcessing(true);
      alert('Processing started');
    },
    onError: (error) => {
      alert(`Error processing video: ${error.message}`);
    }
  });

  const { data: statistics } = useQuery({
    queryKey: ['statistics'],
    queryFn: api.getStatistics,
    refetchInterval: 5000,
  });

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('video', file);

    uploadMutation.mutate(formData);
  };

  const handleProcessVideo = async () => {
    if (!videoFile) {
      alert('Please upload a video first');
      return;
    }

    setIsProcessing(true);
    processMutation.mutate({ job_id: videoFile.job_id });
  };

  const handleStartLive = () => {
    sendMessage('start_live', { camera_source: cameraSource });
    setIsLive(true);
  };

  const handleStopLive = () => {
    setIsLive(false);
    // Stop live feed through WebSocket
  };

  const cameraOptions = [
    { value: 0, label: 'Primary Camera' },
    { value: 1, label: 'Secondary Camera' },
    { value: 'http://your-camera-feed', label: 'IP Camera' },
  ];

  // Mock video frame for demonstration
  useEffect(() => {
    if (isLive && !statistics?.data?.frame) {
      // Create mock video canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw some mock detections
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 2;
        ctx.strokeRect(100, 100, 150, 80);
        ctx.fillStyle = 'rgba(0, 255, 0, 0.7)';
        ctx.fillRect(100, 80, 120, 20);
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px Arial';
        ctx.fillText('Car ID:1 0.85', 105, 95);
      }
    }
  }, [isLive, statistics]);

  const vehicleTypes = [
    { type: 'car', count: statistics?.data?.vehicle_counts?.car || 0, color: '#00ff00' },
    { type: 'truck', count: statistics?.data?.vehicle_counts?.truck || 0, color: '#ff0000' },
    { type: 'bus', count: statistics?.data?.vehicle_counts?.bus || 0, color: '#ffff00' },
    { type: 'motorcycle', count: statistics?.data?.vehicle_counts?.motorcycle || 0, color: '#00ffff' },
    { type: 'bicycle', count: statistics?.data?.vehicle_counts?.bicycle || 0, color: '#ff00ff' },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Video Processing
      </Typography>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={2} alignItems="center">
            <Button
              variant="contained"
              component="label"
              startIcon={<Upload />}
              disabled={uploadMutation.isPending}
            >
              Upload Video
              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept="video/*"
                onChange={handleFileUpload}
              />
            </Button>

            <Button
              variant="contained"
              color="primary"
              startIcon={<PlayArrow />}
              onClick={handleProcessVideo}
              disabled={!videoFile || isProcessing || processMutation.isPending}
            >
              {isProcessing ? 'Processing...' : 'Process Video'}
            </Button>

            <Button
              variant="contained"
              color={isLive ? 'error' : 'success'}
              startIcon={isLive ? <Stop /> : <CameraAlt />}
              onClick={isLive ? handleStopLive : handleStartLive}
              disabled={!connected}
            >
              {isLive ? 'Stop Live' : 'Start Live'}
            </Button>
          </Stack>

          <Stack direction="row" spacing={2} alignItems="center">
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Camera Source</InputLabel>
              <Select
                value={cameraSource}
                label="Camera Source"
                onChange={(e) => setCameraSource(e.target.value)}
                disabled={isLive}
              >
                {cameraOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Tooltip title="Show/Hide Detections">
              <IconButton onClick={() => setShowDetections(!showDetections)}>
                {showDetections ? <Visibility /> : <VisibilityOff />}
              </IconButton>
            </Tooltip>

            <Tooltip title="Zoom In">
              <IconButton onClick={() => setZoom(z => Math.min(3, z + 0.1))}>
                <ZoomIn />
              </IconButton>
            </Tooltip>

            <Tooltip title="Zoom Out">
              <IconButton onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}>
                <ZoomOut />
              </IconButton>
            </Tooltip>

            <Chip 
              label={`${zoom.toFixed(1)}x`} 
              variant="outlined"
              size="small"
            />
          </Stack>
        </Stack>

        {!connected && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            Not connected to server. Please check your connection.
          </Alert>
        )}
      </Paper>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ 
            p: 2, 
            position: 'relative', 
            overflow: 'hidden',
            bgcolor: 'background.default',
            height: '70vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Box sx={{ 
              transform: `scale(${zoom})`, 
              transformOrigin: 'center',
              maxWidth: '100%',
              maxHeight: '100%',
              overflow: 'hidden',
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider'
            }}>
              <canvas
                ref={canvasRef}
                width={1280}
                height={720}
                style={{
                  width: '100%',
                  height: 'auto',
                  background: '#000',
                  display: 'block',
                }}
              />
            </Box>

            {!isLive && !isProcessing && (
              <Box sx={{ 
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
                color: 'text.secondary'
              }}>
                <CameraAlt sx={{ fontSize: 60, mb: 2, opacity: 0.5 }} />
                <Typography variant="h6" gutterBottom>
                  {connected ? 'Start live feed or upload a video' : 'Not connected to server'}
                </Typography>
                <Typography variant="body2">
                  Click "Start Live" or "Upload Video" to begin
                </Typography>
              </Box>
            )}

            {(isLive || isProcessing) && (
              <Box sx={{ 
                position: 'absolute', 
                top: 16, 
                right: 16, 
                zIndex: 10,
                display: 'flex',
                gap: 1,
                flexWrap: 'wrap'
              }}>
                <Chip
                  label={`${detections?.length || 0} Vehicles`}
                  color="primary"
                  size="small"
                  avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><CameraAlt /></Avatar>}
                />
                {isLive && (
                  <Chip
                    label="Live"
                    color="success"
                    size="small"
                    avatar={<Avatar sx={{ bgcolor: 'success.main' }}><Speed /></Avatar>}
                  />
                )}
                {isProcessing && (
                  <Chip
                    label="Processing"
                    color="warning"
                    size="small"
                    avatar={<Avatar sx={{ bgcolor: 'warning.main' }}><PlayArrow /></Avatar>}
                  />
                )}
              </Box>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Stack spacing={3} sx={{ height: '70vh', overflow: 'auto' }}>
            {/* Processing Controls */}
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Processing Controls
              </Typography>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="body2" gutterBottom>
                    Detection Threshold: {detectionThreshold.toFixed(2)}
                  </Typography>
                  <Slider
                    value={detectionThreshold}
                    onChange={(e, value) => setDetectionThreshold(value)}
                    min={0.1}
                    max={0.9}
                    step={0.05}
                  />
                </Box>

                {isProcessing && (
                  <Box>
                    <Typography variant="body2" gutterBottom>
                      Processing: {processingProgress.toFixed(1)}%
                    </Typography>
                    <LinearProgress 
                      variant="determinate" 
                      value={processingProgress}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>
                )}
              </Stack>
            </Paper>

            {/* Detection Panel */}
            <Paper sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  Detected Vehicles
                </Typography>
                <Badge 
                  badgeContent={detections?.length || 0} 
                  color="primary"
                  max={99}
                >
                  <CameraAlt />
                </Badge>
              </Box>
              
              <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
                <AnimatePresence>
                  {(!detections || detections.length === 0) ? (
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No vehicles detected yet
                      </Typography>
                    </Box>
                  ) : (
                    detections.slice(0, 5).map((det, index) => (
                      <motion.div
                        key={det.track_id || index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                      >
                        <Card 
                          sx={{ 
                            mb: 1, 
                            borderLeft: 3,
                            borderColor: det.anomalies ? 'error.main' : 'success.main'
                          }}
                        >
                          <CardContent sx={{ py: 1, px: 2 }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <Box>
                                <Typography variant="body2" fontWeight="bold">
                                  Vehicle ID: {det.track_id || index}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  Confidence: {det.confidence ? `${(det.confidence * 100).toFixed(1)}%` : 'N/A'}
                                </Typography>
                              </Box>
                              <Chip
                                label={det.anomalies ? 'Alert' : 'Normal'}
                                size="small"
                                color={det.anomalies ? 'error' : 'success'}
                              />
                            </Stack>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </Box>
            </Paper>

            {/* Vehicle Types */}
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Vehicle Types
              </Typography>
              <Stack spacing={1}>
                {vehicleTypes.map((vehicle) => (
                  <Box key={vehicle.type} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ 
                        width: 12, 
                        height: 12, 
                        borderRadius: '50%', 
                        bgcolor: vehicle.color 
                      }} />
                      <Typography variant="body2">
                        {vehicle.type.charAt(0).toUpperCase() + vehicle.type.slice(1)}
                      </Typography>
                    </Box>
                    <Typography variant="body2" fontWeight="bold">
                      {vehicle.count}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Paper>

            {/* System Status */}
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                System Status
              </Typography>
              <Stack spacing={1}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">Connection:</Typography>
                  <Chip 
                    label={connected ? 'Connected' : 'Disconnected'} 
                    size="small" 
                    color={connected ? 'success' : 'error'}
                  />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">Live Feed:</Typography>
                  <Chip 
                    label={isLive ? 'Active' : 'Inactive'} 
                    size="small" 
                    color={isLive ? 'success' : 'default'}
                  />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">Detection:</Typography>
                  <Chip 
                    label={showDetections ? 'Enabled' : 'Disabled'} 
                    size="small" 
                    color={showDetections ? 'primary' : 'default'}
                  />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">FPS:</Typography>
                  <Typography variant="body2">
                    {statistics?.data?.fps?.toFixed(1) || '0.0'}
                  </Typography>
                </Box>
              </Stack>
            </Paper>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
};

export default VideoFeed;