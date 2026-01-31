/**
 * @file About Screen
 * @description App version info and update management
 */

import React, { useState } from 'react';
import { StyleSheet, View, ScrollView, Linking, Image } from 'react-native';
import {
  Appbar,
  List,
  Button,
  Text,
  useTheme,
  Divider,
  Surface,
  ActivityIndicator,
  Chip,
} from 'react-native-paper';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MD3Theme } from 'react-native-paper';

import { useAppUpdate } from '@/hooks/useAppUpdate';
import { useTranslation } from '@/i18n';
import { APP_VERSION, BUILD_NUMBER } from '@/config/env';

export default function AboutScreen() {
  const theme = useTheme<MD3Theme>();
  const router = useRouter();
  const { t } = useTranslation();

  const {
    currentVersion,
    buildNumber,
    runtimeVersion,
    isUpdateAvailable,
    isUpdatePending,
    isChecking,
    isDownloading,
    isLatest,
    error,
    checkForUpdate,
    downloadUpdate,
    applyUpdate,
  } = useAppUpdate();

  const handleCheckUpdate = async () => {
    const hasUpdate = await checkForUpdate();
    if (hasUpdate) {
      await downloadUpdate();
    }
  };

  const handleOpenPrivacyPolicy = () => {
    router.push('/settings/privacy-policy');
  };

  const handleOpenTerms = () => {
    router.push('/settings/terms-of-service');
  };

  const handleOpenGithub = () => {
    Linking.openURL('https://github.com/yourusername/vault-protector');
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={['bottom']}
    >
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title={t('about.title')} />
      </Appbar.Header>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* App Logo and Name */}
        <Surface style={[styles.logoSection, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <View style={[styles.logoContainer, { backgroundColor: theme.colors.primary }]}>
            <Text style={styles.logoText}>VP</Text>
          </View>
          <Text variant="headlineSmall" style={styles.appName}>
            Vault Protector
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {t('about.tagline')}
          </Text>
        </Surface>

        {/* Version Info */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            {t('about.versionInfo')}
          </Text>
          
          <View style={styles.versionRow}>
            <Text variant="bodyMedium">{t('about.version')}</Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.primary }}>
              {currentVersion || APP_VERSION}
            </Text>
          </View>
          
          <View style={styles.versionRow}>
            <Text variant="bodyMedium">{t('about.build')}</Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {buildNumber || BUILD_NUMBER}
            </Text>
          </View>

          {runtimeVersion && (
            <View style={styles.versionRow}>
              <Text variant="bodyMedium">{t('about.runtime')}</Text>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {runtimeVersion}
              </Text>
            </View>
          )}

          <Divider style={styles.divider} />

          {/* Update Status */}
          <View style={styles.updateSection}>
            {isLatest && !isUpdateAvailable && (
              <View style={styles.statusRow}>
                <Chip icon="check-circle" mode="flat" style={{ backgroundColor: theme.colors.primaryContainer }}>
                  {t('about.upToDate')}
                </Chip>
              </View>
            )}

            {isUpdateAvailable && !isUpdatePending && (
              <View style={styles.statusRow}>
                <Chip icon="arrow-down-circle" mode="flat" style={{ backgroundColor: theme.colors.tertiaryContainer }}>
                  {t('about.updateAvailable')}
                </Chip>
              </View>
            )}

            {isUpdatePending && (
              <View style={styles.statusRow}>
                <Chip icon="restart" mode="flat" style={{ backgroundColor: theme.colors.secondaryContainer }}>
                  {t('about.updateReady')}
                </Chip>
              </View>
            )}

            {error && (
              <Text variant="bodySmall" style={{ color: theme.colors.error, marginBottom: 8 }}>
                {error}
              </Text>
            )}

            <View style={styles.buttonRow}>
              {isUpdatePending ? (
                <Button
                  mode="contained"
                  onPress={applyUpdate}
                  icon="restart"
                >
                  {t('about.restartToUpdate')}
                </Button>
              ) : isUpdateAvailable ? (
                <Button
                  mode="contained"
                  onPress={downloadUpdate}
                  loading={isDownloading}
                  disabled={isDownloading}
                  icon="download"
                >
                  {isDownloading ? t('about.downloading') : t('about.downloadUpdate')}
                </Button>
              ) : (
                <Button
                  mode="outlined"
                  onPress={handleCheckUpdate}
                  loading={isChecking}
                  disabled={isChecking}
                  icon="refresh"
                >
                  {isChecking ? t('about.checking') : t('about.checkForUpdates')}
                </Button>
              )}
            </View>
          </View>
        </Surface>

        {/* Legal Links */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            {t('about.legal')}
          </Text>
          
          <List.Item
            title={t('settings.privacyPolicy')}
            left={(props) => <List.Icon {...props} icon="shield-lock" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={handleOpenPrivacyPolicy}
          />
          <List.Item
            title={t('settings.termsOfService')}
            left={(props) => <List.Icon {...props} icon="file-document" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={handleOpenTerms}
          />
        </Surface>

        {/* Credits */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            {t('about.credits')}
          </Text>
          
          <Text variant="bodyMedium" style={styles.creditsText}>
            {t('about.madeWith')}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
            © 2024-2026 Vault Protector
          </Text>
        </Surface>
      </ScrollView>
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
  contentContainer: {
    padding: 16,
    gap: 16,
  },
  logoSection: {
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  appName: {
    fontWeight: '600',
    marginBottom: 4,
  },
  section: {
    padding: 16,
    borderRadius: 12,
  },
  sectionTitle: {
    fontWeight: '600',
    marginBottom: 12,
  },
  versionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  divider: {
    marginVertical: 12,
  },
  updateSection: {
    alignItems: 'center',
  },
  statusRow: {
    marginBottom: 12,
  },
  buttonRow: {
    width: '100%',
  },
  creditsText: {
    textAlign: 'center',
    marginBottom: 8,
  },
});
