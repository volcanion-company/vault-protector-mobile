/**
 * @file Sync Settings Screen
 * @description Configure sync preferences
 */

import React, { useState } from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import {
  Appbar,
  List,
  Switch,
  useTheme,
  Divider,
  Text,
  RadioButton,
  Portal,
  Modal,
} from 'react-native-paper';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MD3Theme } from 'react-native-paper';

import { useSyncSettings, SYNC_INTERVALS, useNetwork } from '@/hooks';
import { useTranslation } from '@/i18n';
import type { SyncIntervalValue } from '@/stores';

export default function SyncSettingsScreen() {
  const theme = useTheme<MD3Theme>();
  const router = useRouter();
  const { t } = useTranslation();
  const { isConnected, isWifi } = useNetwork();

  const {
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
  } = useSyncSettings();

  const [showIntervalPicker, setShowIntervalPicker] = useState(false);

  const handleIntervalSelect = (value: SyncIntervalValue) => {
    setSyncInterval(value);
    setShowIntervalPicker(false);
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={['bottom']}
    >
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title={t('syncSettings.title')} />
      </Appbar.Header>

      <ScrollView style={styles.content}>
        {/* Network Status */}
        <View style={[styles.statusCard, { backgroundColor: theme.colors.surfaceVariant }]}>
          <View style={styles.statusRow}>
            <List.Icon 
              icon={isConnected ? 'wifi' : 'wifi-off'} 
              color={isConnected ? theme.colors.primary : theme.colors.error}
            />
            <View style={styles.statusText}>
              <Text variant="bodyMedium">
                {isConnected 
                  ? (isWifi ? t('syncSettings.connectedWifi') : t('syncSettings.connectedMobile'))
                  : t('syncSettings.offline')
                }
              </Text>
            </View>
          </View>
        </View>

        {/* Auto Sync Toggle */}
        <List.Item
          title={t('syncSettings.autoSync')}
          description={t('syncSettings.autoSyncDescription')}
          left={(props) => <List.Icon {...props} icon="sync" />}
          right={() => (
            <Switch
              value={autoSyncEnabled}
              onValueChange={toggleAutoSync}
            />
          )}
        />

        <Divider />

        {/* Sync Interval */}
        <List.Item
          title={t('syncSettings.syncInterval')}
          description={getIntervalLabel(syncInterval)}
          left={(props) => <List.Icon {...props} icon="timer-outline" />}
          onPress={() => setShowIntervalPicker(true)}
          disabled={!autoSyncEnabled}
          style={!autoSyncEnabled && styles.disabled}
        />

        <Divider />

        {/* Sync on WiFi Only */}
        <List.Item
          title={t('syncSettings.wifiOnly')}
          description={t('syncSettings.wifiOnlyDescription')}
          left={(props) => <List.Icon {...props} icon="wifi" />}
          right={() => (
            <Switch
              value={syncOnWifiOnly}
              onValueChange={toggleSyncOnWifiOnly}
              disabled={!autoSyncEnabled}
            />
          )}
          disabled={!autoSyncEnabled}
          style={!autoSyncEnabled && styles.disabled}
        />

        <Divider />

        {/* Sync on App Open */}
        <List.Item
          title={t('syncSettings.syncOnOpen')}
          description={t('syncSettings.syncOnOpenDescription')}
          left={(props) => <List.Icon {...props} icon="launch" />}
          right={() => (
            <Switch
              value={syncOnAppOpen}
              onValueChange={toggleSyncOnAppOpen}
            />
          )}
        />

        {/* Info */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.surfaceVariant }]}>
          <List.Icon icon="information-outline" color={theme.colors.primary} />
          <Text variant="bodySmall" style={styles.infoText}>
            {t('syncSettings.info')}
          </Text>
        </View>
      </ScrollView>

      {/* Interval Picker Modal */}
      <Portal>
        <Modal
          visible={showIntervalPicker}
          onDismiss={() => setShowIntervalPicker(false)}
          contentContainerStyle={[
            styles.modal,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <Text variant="titleMedium" style={styles.modalTitle}>
            {t('syncSettings.selectInterval')}
          </Text>
          <RadioButton.Group
            value={String(syncInterval)}
            onValueChange={(value) => handleIntervalSelect(Number(value) as SyncIntervalValue)}
          >
            {intervalOptions.map((option) => (
              <RadioButton.Item
                key={option.value}
                label={option.label}
                value={String(option.value)}
              />
            ))}
          </RadioButton.Group>
        </Modal>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  statusCard: {
    margin: 16,
    padding: 12,
    borderRadius: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    marginLeft: 8,
  },
  disabled: {
    opacity: 0.5,
  },
  infoCard: {
    margin: 16,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    marginLeft: 8,
  },
  modal: {
    margin: 20,
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    marginBottom: 16,
  },
});
