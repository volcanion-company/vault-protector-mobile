/**
 * @file Change Password Screen
 * @description Change Master Password
 */

import React, { useState, useCallback } from 'react';
import { StyleSheet, ScrollView, View, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  useTheme,
  HelperText,
  Card,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import type { MD3Theme } from 'react-native-paper';

import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from '@/i18n';

export default function ChangePasswordScreen() {
  const theme = useTheme<MD3Theme>();
  const router = useRouter();
  const { t } = useTranslation();
  const { changePassword, isChangingPassword } = useAuth();

  // Form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Visibility state
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Error state
  const [errors, setErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});

  // Validate form
  const validate = useCallback(() => {
    const newErrors: typeof errors = {};

    if (!currentPassword) {
      newErrors.currentPassword = t('changePassword.currentPasswordRequired');
    }

    if (!newPassword) {
      newErrors.newPassword = t('changePassword.newPasswordRequired');
    } else if (newPassword.length < 12) {
      newErrors.newPassword = t('errors.passwordMinLength');
    } else if (!/[A-Z]/.test(newPassword)) {
      newErrors.newPassword = t('errors.passwordUppercase');
    } else if (!/[a-z]/.test(newPassword)) {
      newErrors.newPassword = t('errors.passwordLowercase');
    } else if (!/[0-9]/.test(newPassword)) {
      newErrors.newPassword = t('errors.passwordNumber');
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = t('errors.confirmPasswordRequired');
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = t('errors.passwordMismatch');
    }

    if (currentPassword && newPassword && currentPassword === newPassword) {
      newErrors.newPassword = t('changePassword.passwordMustBeDifferent');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [currentPassword, newPassword, confirmPassword, t]);

  // Handle submit
  const handleSubmit = useCallback(async () => {
    if (!validate()) return;

    try {
      await changePassword({ currentPassword, newPassword });
      Alert.alert(
        t('common.success'),
        t('changePassword.success'),
        [
          {
            text: t('common.confirm'),
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      Alert.alert(t('common.error'), (error as Error).message);
    }
  }, [validate, changePassword, currentPassword, newPassword, router, t]);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={['bottom']}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Warning Card */}
          <Card style={[styles.warningCard, { backgroundColor: theme.colors.errorContainer }]}>
            <Card.Content>
              <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer }}>
                ⚠️ {t('changePassword.warning')}
              </Text>
            </Card.Content>
          </Card>

          {/* Form */}
          <View style={styles.form}>
            {/* Current Password */}
            <View style={styles.inputContainer}>
              <TextInput
                label={t('changePassword.currentPassword')}
                value={currentPassword}
                onChangeText={(text) => {
                  setCurrentPassword(text);
                  if (errors.currentPassword) {
                    setErrors((prev) => ({ ...prev, currentPassword: undefined }));
                  }
                }}
                mode="outlined"
                secureTextEntry={!showCurrentPassword}
                right={
                  <TextInput.Icon
                    icon={showCurrentPassword ? 'eye-off' : 'eye'}
                    onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                  />
                }
                error={!!errors.currentPassword}
              />
              {errors.currentPassword && (
                <HelperText type="error" visible>
                  {errors.currentPassword}
                </HelperText>
              )}
            </View>

            {/* New Password */}
            <View style={styles.inputContainer}>
              <TextInput
                label={t('changePassword.newPassword')}
                value={newPassword}
                onChangeText={(text) => {
                  setNewPassword(text);
                  if (errors.newPassword) {
                    setErrors((prev) => ({ ...prev, newPassword: undefined }));
                  }
                }}
                mode="outlined"
                secureTextEntry={!showNewPassword}
                right={
                  <TextInput.Icon
                    icon={showNewPassword ? 'eye-off' : 'eye'}
                    onPress={() => setShowNewPassword(!showNewPassword)}
                  />
                }
                error={!!errors.newPassword}
              />
              {errors.newPassword ? (
                <HelperText type="error" visible>
                  {errors.newPassword}
                </HelperText>
              ) : (
                <HelperText type="info" visible>
                  {t('auth.passwordRequirements')}
                </HelperText>
              )}
            </View>

            {/* Confirm Password */}
            <View style={styles.inputContainer}>
              <TextInput
                label={t('changePassword.confirmNewPassword')}
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (errors.confirmPassword) {
                    setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }
                }}
                mode="outlined"
                secureTextEntry={!showConfirmPassword}
                right={
                  <TextInput.Icon
                    icon={showConfirmPassword ? 'eye-off' : 'eye'}
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  />
                }
                error={!!errors.confirmPassword}
              />
              {errors.confirmPassword && (
                <HelperText type="error" visible>
                  {errors.confirmPassword}
                </HelperText>
              )}
            </View>
          </View>

          {/* Submit Button */}
          <View style={styles.buttonContainer}>
            <Button
              mode="contained"
              onPress={handleSubmit}
              loading={isChangingPassword}
              disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword}
              style={styles.button}
            >
              {t('changePassword.changePassword')}
            </Button>
          </View>

          {/* Info text */}
          <View style={styles.infoContainer}>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
              {t('changePassword.info')}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  warningCard: {
    marginBottom: 24,
  },
  form: {
    gap: 8,
  },
  inputContainer: {
    marginBottom: 8,
  },
  buttonContainer: {
    marginTop: 24,
  },
  button: {
    paddingVertical: 6,
  },
  infoContainer: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
});
