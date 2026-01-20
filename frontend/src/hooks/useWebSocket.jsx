import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useSnackbar } from 'notistack';

const WebSocketContext = createContext(null);

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within WebSocketProvider');
  }
  return context;
};

export const WebSocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [videoFrame, setVideoFrame] = useState(null);
  const [liveStats, setLiveStats] = useState(null);
  const [detections, setDetections] = useState([]);
  const { enqueueSnackbar, closeSnackbar } = useSnackbar();

  const connectSocket = useCallback(() => {
    const socketUrl = import.meta.env.VITE_WS_URL || 'http://localhost:5000';
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    newSocket.on('connect', () => {
      console.log('✅ WebSocket connected');
      setConnected(true);
      enqueueSnackbar('Connected to server', { 
        variant: 'success',
        autoHideDuration: 2000 
      });
    });

    newSocket.on('disconnect', (reason) => {
      console.log('❌ WebSocket disconnected:', reason);
      setConnected(false);
      if (reason === 'io server disconnect') {
        enqueueSnackbar('Server disconnected', { 
          variant: 'error',
          autoHideDuration: 3000 
        });
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      enqueueSnackbar('Connection error', { 
        variant: 'error',
        autoHideDuration: 3000 
      });
    });

    newSocket.on('video_frame', (data) => {
      if (data.frame) {
        setVideoFrame(`data:image/jpeg;base64,${data.frame}`);
      }
      if (data.detections) {
        setDetections(data.detections);
      }
      if (data.stats) {
        setLiveStats(data.stats);
      }
    });

    newSocket.on('anomaly_detected', (data) => {
      enqueueSnackbar(`🚨 Anomaly detected: ${data.anomaly_type}`, {
        variant: 'warning',
        persist: true,
        action: (key) => (
          <button 
            onClick={() => closeSnackbar(key)} 
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'white', 
              cursor: 'pointer',
              padding: '5px 10px',
              marginLeft: '10px'
            }}
          >
            Dismiss
          </button>
        ),
      });
    });

    newSocket.on('statistics_update', (data) => {
      setLiveStats(data);
    });

    newSocket.on('processing_progress', (data) => {
      console.log('Processing progress:', data.progress);
    });

    newSocket.on('processing_error', (data) => {
      enqueueSnackbar(`Processing error: ${data.error}`, {
        variant: 'error',
        autoHideDuration: 5000
      });
    });

    setSocket(newSocket);

    return () => {
      if (newSocket) {
        newSocket.disconnect();
      }
    };
  }, [enqueueSnackbar, closeSnackbar]);

  useEffect(() => {
    const cleanup = connectSocket();
    
    return cleanup;
  }, [connectSocket]);

  const sendMessage = useCallback((event, data) => {
    if (socket && connected) {
      socket.emit(event, data);
    } else {
      console.error('Cannot send message: Socket not connected');
    }
  }, [socket, connected]);

  const requestStatistics = useCallback(() => {
    sendMessage('request_statistics');
  }, [sendMessage]);

  const resetCounters = useCallback(() => {
    sendMessage('reset_counters');
  }, [sendMessage]);

  const startLiveFeed = useCallback((cameraSource = 0) => {
    sendMessage('start_live', { camera_source: cameraSource });
  }, [sendMessage]);

  const value = {
    socket,
    connected,
    videoFrame,
    liveStats,
    detections,
    sendMessage,
    requestStatistics,
    resetCounters,
    startLiveFeed,
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};