/**
 * @file useAppUpdate Hook
 * @description Hook for managing app updates using expo-updates
 */

import { useState, useEffect, useCallback } from 'react';
import * as Updates from 'expo-updates';
import * as Application from 'expo-application';
import { Alert, Platform } from 'react-native';
import { useTranslation } from '@/i18n';

interface UpdateInfo {
  isUpdateAvailable: boolean;
  isUpdatePending: boolean;
  manifest: Updates.Manifest | null;
}

interface UseAppUpdateReturn {
  // App info
  currentVersion: string | null;
  buildNumber: string | null;
  runtimeVersion: string | null;
  
  // Update state
  isUpdateAvailable: boolean;
  isUpdatePending: boolean;
  isChecking: boolean;
  isDownloading: boolean;
  isLatest: boolean;
  error: string | null;
  
  // Actions
  checkForUpdate: () => Promise<boolean>;
  downloadUpdate: () => Promise<boolean>;
  applyUpdate: () => Promise<void>;
  showUpdatePrompt: () => void;
}

export function useAppUpdate(): UseAppUpdateReturn {
  const { t } = useTranslation();
  
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo>({
    isUpdateAvailable: false,
    isUpdatePending: false,
    manifest: null,
  });
  const [isChecking, setIsChecking] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isLatest, setIsLatest] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get app version info
  const currentVersion = Application.nativeApplicationVersion;
  const buildNumber = Application.nativeBuildVersion;
  const runtimeVersion = Updates.runtimeVersion;

  // Check for updates on mount (only in production)
  useEffect(() => {
    if (!__DEV__ && Updates.isEnabled) {
      checkForUpdate();
    }
  }, []);

  // Check for updates
  const checkForUpdate = useCallback(async (): Promise<boolean> => {
    if (__DEV__) {
      console.log('[AppUpdate] Skipping update check in development mode');
      setIsLatest(true);
      return false;
    }

    if (!Updates.isEnabled) {
      console.log('[AppUpdate] Updates are not enabled');
      return false;
    }

    setIsChecking(true);
    setError(null);

    try {
      const update = await Updates.checkForUpdateAsync();
      
      setUpdateInfo({
        isUpdateAvailable: update.isAvailable,
        isUpdatePending: false,
        manifest: update.manifest || null,
      });

      if (!update.isAvailable) {
        setIsLatest(true);
      }

      console.log('[AppUpdate] Update available:', update.isAvailable);
      return update.isAvailable;
    } catch (err) {
      console.error('[AppUpdate] Error checking for updates:', err);
      setError((err as Error).message);
      return false;
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Download update
  const downloadUpdate = useCallback(async (): Promise<boolean> => {
    if (!updateInfo.isUpdateAvailable) {
      return false;
    }

    setIsDownloading(true);
    setError(null);

    try {
      const result = await Updates.fetchUpdateAsync();
      
      setUpdateInfo(prev => ({
        ...prev,
        isUpdatePending: result.isNew,
      }));

      console.log('[AppUpdate] Update downloaded:', result.isNew);
      return result.isNew;
    } catch (err) {
      console.error('[AppUpdate] Error downloading update:', err);
      setError((err as Error).message);
      return false;
    } finally {
      setIsDownloading(false);
    }
  }, [updateInfo.isUpdateAvailable]);

  // Apply update (reload app)
  const applyUpdate = useCallback(async (): Promise<void> => {
    try {
      await Updates.reloadAsync();
    } catch (err) {
      console.error('[AppUpdate] Error applying update:', err);
      setError((err as Error).message);
    }
  }, []);

  // Show update prompt dialog
  const showUpdatePrompt = useCallback(() => {
    if (updateInfo.isUpdatePending) {
      Alert.alert(
        t('appUpdate.updateReady'),
        t('appUpdate.restartToUpdate'),
        [
          { text: t('common.later'), style: 'cancel' },
          { text: t('appUpdate.restart'), onPress: applyUpdate },
        ]
      );
    } else if (updateInfo.isUpdateAvailable) {
      Alert.alert(
        t('appUpdate.updateAvailable'),
        t('appUpdate.newVersionAvailable'),
        [
          { text: t('common.later'), style: 'cancel' },
          { text: t('appUpdate.download'), onPress: downloadUpdate },
        ]
      );
    }
  }, [updateInfo, t, applyUpdate, downloadUpdate]);

  return {
    currentVersion,
    buildNumber,
    runtimeVersion,
    isUpdateAvailable: updateInfo.isUpdateAvailable,
    isUpdatePending: updateInfo.isUpdatePending,
    isChecking,
    isDownloading,
    isLatest,
    error,
    checkForUpdate,
    downloadUpdate,
    applyUpdate,
    showUpdatePrompt,
  };
}

export default useAppUpdate;
