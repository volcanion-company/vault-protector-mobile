/**
 * @file Sync Settings Store
 * @description Zustand store for sync settings
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Sync intervals in milliseconds
export const SYNC_INTERVALS = {
  FIVE_MINUTES: 5 * 60 * 1000,
  FIFTEEN_MINUTES: 15 * 60 * 1000,
  THIRTY_MINUTES: 30 * 60 * 1000,
  ONE_HOUR: 60 * 60 * 1000,
  MANUAL: 0, // Disable auto-sync
} as const;

export type SyncIntervalValue = typeof SYNC_INTERVALS[keyof typeof SYNC_INTERVALS];

export interface SyncSettings {
  autoSyncEnabled: boolean;
  syncInterval: SyncIntervalValue;
  syncOnWifiOnly: boolean;
  syncOnAppOpen: boolean;
}

interface SyncSettingsState extends SyncSettings {
  // Actions
  setAutoSyncEnabled: (enabled: boolean) => void;
  setSyncInterval: (interval: SyncIntervalValue) => void;
  setSyncOnWifiOnly: (enabled: boolean) => void;
  setSyncOnAppOpen: (enabled: boolean) => void;
  resetToDefaults: () => void;
}

const DEFAULT_SETTINGS: SyncSettings = {
  autoSyncEnabled: true,
  syncInterval: SYNC_INTERVALS.FIFTEEN_MINUTES,
  syncOnWifiOnly: false,
  syncOnAppOpen: true,
};

export const useSyncSettingsStore = create<SyncSettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,

      setAutoSyncEnabled: (enabled: boolean) =>
        set({ autoSyncEnabled: enabled }),

      setSyncInterval: (interval: SyncIntervalValue) =>
        set({ syncInterval: interval }),

      setSyncOnWifiOnly: (enabled: boolean) =>
        set({ syncOnWifiOnly: enabled }),

      setSyncOnAppOpen: (enabled: boolean) =>
        set({ syncOnAppOpen: enabled }),

      resetToDefaults: () =>
        set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'sync-settings-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export default useSyncSettingsStore;
