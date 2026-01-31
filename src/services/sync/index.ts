/**
 * @file Sync Services Index
 * @description Export all sync-related services
 */

export { syncService, default, encryptVault, decryptVault } from './syncService';
export type { 
  VaultData, 
  VaultFolder, 
  SyncResult, 
  ConflictInfo,
  VaultBlob,
  EncryptionParams,
} from './syncService';

export { offlineQueueService } from './offlineQueue';
export type { QueuedAction, QueuedActionType } from './offlineQueue';
