/**
 * @file useSyncSettings Hook
 * @description Hook for managing sync settings
 */

import { useCallback, useEffect, useRef } from 'react';
import { useSyncSettingsStore, SYNC_INTERVALS, SyncIntervalValue } from '@/stores';
import { syncService } from '@/services/sync';
import { networkService } from '@/services/network';

export { SYNC_INTERVALS } from '@/stores';

interface UseSyncSettingsReturn {
  // State
  autoSyncEnabled: boolean;
  syncInterval: SyncIntervalValue;
  syncOnWifiOnly: boolean;
  syncOnAppOpen: boolean;

  // Actions
  toggleAutoSync: () => void;
  setSyncInterval: (interval: SyncIntervalValue) => void;
  toggleSyncOnWifiOnly: () => void;
  toggleSyncOnAppOpen: () => void;

  // Helpers
  getIntervalLabel: (interval: SyncIntervalValue) => string;
  intervalOptions: { value: SyncIntervalValue; label: string }[];
}

export function useSyncSettings(): UseSyncSettingsReturn {
  const {
    autoSyncEnabled,
    syncInterval,
    syncOnWifiOnly,
    syncOnAppOpen,
    setAutoSyncEnabled,
    setSyncInterval: setSyncIntervalStore,
    setSyncOnWifiOnly,
    setSyncOnAppOpen,
  } = useSyncSettingsStore();

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Setup auto-sync interval
  useEffect(() => {
    // Clear existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Setup new interval if enabled
    if (autoSyncEnabled && syncInterval > 0) {
      intervalRef.current = setInterval(async () => {
        // Check if we should sync based on network settings
        const { isConnected, isWifi } = await networkService.checkConnection();
        
        if (!isConnected) {
          console.log('[AutoSync] Skipped - offline');
          return;
        }

        if (syncOnWifiOnly && !isWifi) {
          console.log('[AutoSync] Skipped - not on WiFi');
          return;
        }

        console.log('[AutoSync] Running auto-sync...');
        try {
          await syncService.sync();
        } catch (error) {
          console.error('[AutoSync] Failed:', error);
        }
      }, syncInterval);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [autoSyncEnabled, syncInterval, syncOnWifiOnly]);

  const toggleAutoSync = useCallback(() => {
    setAutoSyncEnabled(!autoSyncEnabled);
  }, [autoSyncEnabled, setAutoSyncEnabled]);

  const setSyncInterval = useCallback(
    (interval: SyncIntervalValue) => {
      setSyncIntervalStore(interval);
    },
    [setSyncIntervalStore]
  );

  const toggleSyncOnWifiOnly = useCallback(() => {
    setSyncOnWifiOnly(!syncOnWifiOnly);
  }, [syncOnWifiOnly, setSyncOnWifiOnly]);

  const toggleSyncOnAppOpen = useCallback(() => {
    setSyncOnAppOpen(!syncOnAppOpen);
  }, [syncOnAppOpen, setSyncOnAppOpen]);

  const getIntervalLabel = useCallback((interval: SyncIntervalValue): string => {
    switch (interval) {
      case SYNC_INTERVALS.FIVE_MINUTES:
        return '5 minutes';
      case SYNC_INTERVALS.FIFTEEN_MINUTES:
        return '15 minutes';
      case SYNC_INTERVALS.THIRTY_MINUTES:
        return '30 minutes';
      case SYNC_INTERVALS.ONE_HOUR:
        return '1 hour';
      case SYNC_INTERVALS.MANUAL:
        return 'Manual';
      default:
        return 'Unknown';
    }
  }, []);

  const intervalOptions = [
    { value: SYNC_INTERVALS.FIVE_MINUTES, label: '5 minutes' },
    { value: SYNC_INTERVALS.FIFTEEN_MINUTES, label: '15 minutes' },
    { value: SYNC_INTERVALS.THIRTY_MINUTES, label: '30 minutes' },
    { value: SYNC_INTERVALS.ONE_HOUR, label: '1 hour' },
    { value: SYNC_INTERVALS.MANUAL, label: 'Manual only' },
  ];

  return {
    autoSyncEnabled,
    syncInterval,
    syncOnWifiOnly,
    syncOnAppOpen,
    toggleAutoSync,
    setSyncInterval,
    toggleSyncOnWifiOnly,
    toggleSyncOnAppOpen,
    getIntervalLabel,
    intervalOptions,
  };
}

export default useSyncSettings;
