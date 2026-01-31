/**
 * @file Sessions Screen
 * @description Manage active login sessions
 */

import React, { useCallback } from 'react';
import { StyleSheet, ScrollView, View, Alert, RefreshControl } from 'react-native';
import {
  List,
  Text,
  useTheme,
  Chip,
  Button,
  Card,
  ActivityIndicator,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MD3Theme } from 'react-native-paper';

import { useSessions } from '@/hooks/useSessions';
import { useTranslation } from '@/i18n';
import type { Session } from '@/types/session.types';

export default function SessionsScreen() {
  const theme = useTheme<MD3Theme>();
  const { t } = useTranslation();
  const {
    sessions,
    currentSession,
    otherSessions,
    isLoading,
    refetch,
    revokeSession,
    revokeAllOtherSessions,
    isRevoking,
    isRevokingAll,
  } = useSessions();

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
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Format relative time
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return t('sessions.justNow');
    if (diffMins < 60) return t('sessions.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('sessions.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('sessions.daysAgo', { count: diffDays });
    
    return date.toLocaleDateString();
  };

  // Handle revoke session
  const handleRevokeSession = (session: Session) => {
    Alert.alert(
      t('sessions.endSession'),
      t('sessions.endSessionConfirm', { device: session.device.name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('sessions.endSession'),
          style: 'destructive',
          onPress: async () => {
            try {
              await revokeSession(session.id);
            } catch (error) {
              Alert.alert(t('common.error'), (error as Error).message);
            }
          },
        },
      ]
    );
  };

  // Handle revoke all
  const handleRevokeAll = () => {
    Alert.alert(
      t('sessions.endAllSessions'),
      t('sessions.endAllSessionsConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('sessions.endAll'),
          style: 'destructive',
          onPress: async () => {
            try {
              await revokeAllOtherSessions();
            } catch (error) {
              Alert.alert(t('common.error'), (error as Error).message);
            }
          },
        },
      ]
    );
  };

  const renderSession = (session: Session) => (
    <Card key={session.id} style={styles.sessionCard} mode="outlined">
      <Card.Title
        title={session.device.name}
        subtitle={`${session.device.platform.toUpperCase()} • ${session.ipAddress}`}
        left={(props) => (
          <List.Icon {...props} icon={getPlatformIcon(session.device.platform)} />
        )}
        right={() =>
          session.isCurrent ? (
            <Chip
              mode="outlined"
              compact
              style={[styles.chip, { borderColor: theme.colors.primary, marginRight: 8 }]}
              textStyle={[styles.chipText, { color: theme.colors.primary }]}
            >
              {t('sessions.currentSession')}
            </Chip>
          ) : null
        }
      />
      <Card.Content>
        <View style={styles.sessionDetails}>
          <View style={styles.detailRow}>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t('sessions.signedIn')}:
            </Text>
            <Text variant="bodySmall">{formatDate(session.createdAt)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t('sessions.lastActive')}:
            </Text>
            <Text variant="bodySmall">{formatRelativeTime(session.lastActivityAt)}</Text>
          </View>
        </View>
      </Card.Content>
      {!session.isCurrent && (
        <Card.Actions>
          <Button
            mode="text"
            textColor={theme.colors.error}
            onPress={() => handleRevokeSession(session)}
            loading={isRevoking}
          >
            {t('sessions.endSession')}
          </Button>
        </Card.Actions>
      )}
    </Card>
  );

  if (isLoading && sessions.length === 0) {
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
        contentContainerStyle={styles.scrollContent}
      >
        {/* Info text */}
        <View style={styles.infoContainer}>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {t('sessions.description')}
          </Text>
        </View>

        {/* Current Session */}
        {currentSession && (
          <View style={styles.section}>
            <Text variant="titleSmall" style={styles.sectionTitle}>
              {t('sessions.currentSession')}
            </Text>
            {renderSession(currentSession)}
          </View>
        )}

        {/* Other Sessions */}
        {otherSessions.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text variant="titleSmall">{t('sessions.otherSessions')}</Text>
              <Button
                mode="text"
                compact
                textColor={theme.colors.error}
                onPress={handleRevokeAll}
                loading={isRevokingAll}
              >
                {t('sessions.endAll')}
              </Button>
            </View>
            {otherSessions.map(renderSession)}
          </View>
        )}

        {sessions.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {t('sessions.noSessions')}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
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
  section: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sessionCard: {
    marginBottom: 8,
  },
  sessionDetails: {
    gap: 4,
    paddingBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 8,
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
