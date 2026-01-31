/**
 * @file Settings Stack Layout
 * @description Stack navigator for settings-related screens
 */

import { Stack } from 'expo-router';
import { useTheme } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { useTranslation } from '@/i18n';

export default function SettingsLayout() {
  const theme = useTheme<MD3Theme>();
  const { t } = useTranslation();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.onSurface,
        headerTitleStyle: {
          fontWeight: '600',
        },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="privacy-policy"
        options={{
          title: t('settings.privacyPolicy'),
        }}
      />
      <Stack.Screen
        name="terms-of-service"
        options={{
          title: t('settings.termsOfService'),
        }}
      />
      <Stack.Screen
        name="devices"
        options={{
          title: t('devices.title'),
        }}
      />
      <Stack.Screen
        name="sessions"
        options={{
          title: t('sessions.title'),
        }}
      />
      <Stack.Screen
        name="change-password"
        options={{
          title: t('changePassword.title'),
        }}
      />
      <Stack.Screen
        name="sync"
        options={{
          title: t('syncSettings.title'),
        }}
      />
      <Stack.Screen
        name="about"
        options={{
          title: t('about.title'),
        }}
      />
    </Stack>
  );
}
