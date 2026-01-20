import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useStatsStore = create(
  persist(
    (set, get) => ({
      // State
      totalRevenue: 0,
      vehicleCounts: {
        car: 0,
        truck: 0,
        bus: 0,
        motorcycle: 0,
        bicycle: 0,
        other: 0,
      },
      laneStats: {
        lane1: { count: 0, revenue: 0 },
        lane2: { count: 0, revenue: 0 },
        lane3: { count: 0, revenue: 0 },
      },
      anomalies: [],
      activeVehicles: 0,
      processingStats: {
        fps: 0,
        processingTime: 0,
        totalFrames: 0,
      },
      historicalData: {
        revenueTrend: [],
        anomalyTrend: [],
        vehicleDistribution: [],
      },
      
      // Actions
      updateStats: (newStats) => set((state) => ({
        totalRevenue: newStats.totalRevenue || state.totalRevenue,
        vehicleCounts: { ...state.vehicleCounts, ...newStats.vehicleCounts },
        laneStats: { ...state.laneStats, ...newStats.laneStats },
        anomalies: newStats.anomalies || state.anomalies,
        activeVehicles: newStats.activeVehicles || state.activeVehicles,
        processingStats: {
          ...state.processingStats,
          ...newStats.processingStats,
        },
      })),
      
      updateHistoricalData: (data) => set((state) => ({
        historicalData: {
          ...state.historicalData,
          ...data,
        },
      })),
      
      updateProcessingStats: (stats) => set((state) => ({
        processingStats: {
          ...state.processingStats,
          ...stats,
        },
      })),
      
      addAnomaly: (anomaly) => set((state) => ({
        anomalies: [anomaly, ...state.anomalies].slice(0, 100),
      })),
      
      resetStats: () => set({
        totalRevenue: 0,
        vehicleCounts: {
          car: 0,
          truck: 0,
          bus: 0,
          motorcycle: 0,
          bicycle: 0,
          other: 0,
        },
        laneStats: {
          lane1: { count: 0, revenue: 0 },
          lane2: { count: 0, revenue: 0 },
          lane3: { count: 0, revenue: 0 },
        },
        anomalies: [],
        activeVehicles: 0,
        processingStats: {
          fps: 0,
          processingTime: 0,
          totalFrames: 0,
        },
      }),
      
      // Computed values
      getTotalVehicles: () => {
        const state = get();
        return Object.values(state.vehicleCounts).reduce((sum, count) => sum + count, 0);
      },
      
      getRevenueByVehicleType: (type) => {
        const state = get();
        const count = state.vehicleCounts[type] || 0;
        const tollRates = {
          car: 80,
          truck: 200,
          bus: 150,
          motorcycle: 20,
          bicycle: 10,
          other: 150,
        };
        return count * (tollRates[type] || 0);
      },
      
      getAnomalyStats: () => {
        const state = get();
        const total = state.anomalies.length;
        const byType = state.anomalies.reduce((acc, anomaly) => {
          const type = anomaly.anomaly_type || 'unknown';
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        }, {});
        
        const resolved = state.anomalies.filter(a => a.resolved).length;
        
        return { 
          total, 
          byType, 
          resolved,
          unresolved: total - resolved 
        };
      },
      
      getLanePerformance: () => {
        const state = get();
        return Object.entries(state.laneStats).map(([lane, data]) => ({
          lane,
          ...data,
          efficiency: data.count > 0 ? data.revenue / data.count : 0
        }));
      },
      
      getHourlyTrend: () => {
        const state = get();
        if (!state.historicalData.revenueTrend) return [];
        
        return state.historicalData.revenueTrend.map(item => ({
          hour: item.date || item.hour,
          revenue: item.revenue,
          vehicles: item.vehicles
        }));
      },
    }),
    {
      name: 'toll-stats-store',
      partialize: (state) => ({
        totalRevenue: state.totalRevenue,
        vehicleCounts: state.vehicleCounts,
        laneStats: state.laneStats,
        anomalies: state.anomalies,
        historicalData: state.historicalData,
      }),
    }
  )
);