/**
 * @file Hooks index
 * @description Export all custom hooks
 */

export { useAuth, default as useAuthHook } from './useAuth';
export { useBiometric, default as useBiometricHook } from './useBiometric';
export { useClipboard, default as useClipboardHook, type ClipboardOptions } from './useClipboard';
export { useVault, VAULT_QUERY_KEYS, default as useVaultHook } from './useVault';
export { usePasswordGenerator, type GeneratorMode, default as usePasswordGeneratorHook } from './usePasswordGenerator';
export { useDevices, DEVICE_QUERY_KEYS } from './useDevices';
export { useSessions, SESSION_QUERY_KEYS } from './useSessions';
export { useNetwork, default as useNetworkHook } from './useNetwork';
export { useSyncSettings, SYNC_INTERVALS, default as useSyncSettingsHook } from './useSyncSettings';
export { useAppUpdate, default as useAppUpdateHook } from './useAppUpdate';
