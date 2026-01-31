/**
 * @file Devices Screen
 * @description Manage registered devices
 */

import React, { useCallback, useState } from 'react';
import { StyleSheet, ScrollView, View, Alert, RefreshControl } from 'react-native';
import {
  List,
  Text,
  useTheme,
  Chip,
  IconButton,
  Menu,
  Dialog,
  Portal,
  Button,
  TextInput,
  ActivityIndicator,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MD3Theme } from 'react-native-paper';

import { useDevices } from '@/hooks/useDevices';
import { useTranslation } from '@/i18n';
import type { Device } from '@/types/device.types';

export default function DevicesScreen() {
  const theme = useTheme<MD3Theme>();
  const { t } = useTranslation();
  const {
    devices,
    isLoading,
    refetch,
    deleteDevice,
    updateDevice,
    trustDevice,
    isDeleting,
    isUpdating,
    isTrusting,
  } = useDevices();

  // Menu state
  const [menuVisible, setMenuVisible] = useState<string | null>(null);
  
  // Rename dialog state
  const [renameDialogVisible, setRenameDialogVisible] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [newDeviceName, setNewDeviceName] = useState('');

  // Get platform icon
  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'ios':
        return 'apple';
      case 'android':
        return 'android';
      case 'web':
        return 'web';
      case 'desktop':
        return 'desktop-classic';
      default:
        return 'devices';
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return t('devices.justNow');
    if (diffMins < 60) return t('devices.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('devices.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('devices.daysAgo', { count: diffDays });
    
    return date.toLocaleDateString();
  };

  // Handle device actions
  const handleOpenMenu = (deviceId: string) => {
    setMenuVisible(deviceId);
  };

  const handleCloseMenu = () => {
    setMenuVisible(null);
  };

  const handleRename = (device: Device) => {
    handleCloseMenu();
    setSelectedDevice(device);
    setNewDeviceName(device.name);
    setRenameDialogVisible(true);
  };

  const handleConfirmRename = async () => {
    if (!selectedDevice || !newDeviceName.trim()) return;
    
    try {
      await updateDevice(selectedDevice.id, newDeviceName.trim());
      setRenameDialogVisible(false);
      setSelectedDevice(null);
      setNewDeviceName('');
    } catch (error) {
      Alert.alert(t('common.error'), (error as Error).message);
    }
  };

  const handleTrust = async (device: Device) => {
    handleCloseMenu();
    try {
      await trustDevice(device.id);
    } catch (error) {
      Alert.alert(t('common.error'), (error as Error).message);
    }
  };

  const handleDelete = (device: Device) => {
    handleCloseMenu();
    Alert.alert(
      t('devices.removeDevice'),
      t('devices.removeDeviceConfirm', { name: device.name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDevice(device.id);
            } catch (error) {
              Alert.alert(t('common.error'), (error as Error).message);
            }
          },
        },
      ]
    );
  };

  const renderDevice = (device: Device) => (
    <List.Item
      key={device.id}
      title={device.name}
      description={`${device.platform.toUpperCase()} • ${t('devices.lastSeen')}: ${formatDate(device.lastSeenAt)}`}
      left={(props) => (
        <List.Icon {...props} icon={getPlatformIcon(device.platform)} />
      )}
      right={() => (
        <View style={styles.rightContainer}>
          {device.isCurrent && (
            <Chip
              mode="outlined"
              compact
              style={[styles.chip, { borderColor: theme.colors.primary }]}
              textStyle={[styles.chipText, { color: theme.colors.primary }]}
            >
              {t('devices.thisDevice')}
            </Chip>
          )}
          {device.trusted && !device.isCurrent && (
            <Chip
              mode="outlined"
              compact
              icon="shield-check"
              style={[styles.chip, { borderColor: theme.colors.tertiary }]}
              textStyle={[styles.chipText, { color: theme.colors.tertiary }]}
            >
              {t('devices.trusted')}
            </Chip>
          )}
          {!device.isCurrent && (
            <Menu
              visible={menuVisible === device.id}
              onDismiss={handleCloseMenu}
              anchor={
                <IconButton
                  icon="dots-vertical"
                  size={20}
                  onPress={() => handleOpenMenu(device.id)}
                />
              }
            >
              <Menu.Item
                leadingIcon="pencil"
                onPress={() => handleRename(device)}
                title={t('devices.rename')}
              />
              {!device.trusted && (
                <Menu.Item
                  leadingIcon="shield-check"
                  onPress={() => handleTrust(device)}
                  title={t('devices.markTrusted')}
                />
              )}
              <Menu.Item
                leadingIcon="delete"
                onPress={() => handleDelete(device)}
                title={t('devices.remove')}
                titleStyle={{ color: theme.colors.error }}
              />
            </Menu>
          )}
        </View>
      )}
      style={styles.listItem}
    />
  );

  if (isLoading && devices.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={['bottom']}
    >
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} />
        }
      >
        {/* Info text */}
        <View style={styles.infoContainer}>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {t('devices.description')}
          </Text>
        </View>

        {/* Devices list */}
        <List.Section>
          {devices.map(renderDevice)}
        </List.Section>

        {devices.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {t('devices.noDevices')}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Rename Dialog */}
      <Portal>
        <Dialog visible={renameDialogVisible} onDismiss={() => setRenameDialogVisible(false)}>
          <Dialog.Title>{t('devices.renameDevice')}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              value={newDeviceName}
              onChangeText={setNewDeviceName}
              mode="outlined"
              label={t('devices.deviceName')}
              autoFocus
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRenameDialogVisible(false)}>{t('common.cancel')}</Button>
            <Button
              onPress={handleConfirmRename}
              loading={isUpdating}
              disabled={!newDeviceName.trim() || isUpdating}
            >
              {t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
  },
  infoContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  listItem: {
    paddingRight: 8,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  chip: {
    paddingVertical: 0,
  },
  chipText: {
    fontSize: 11,
    lineHeight: 16,
    marginVertical: 2,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
});
