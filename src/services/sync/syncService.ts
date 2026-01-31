/**
 * @file Sync Service - Vault synchronization logic
 * @description Handles vault sync between local storage and server
 */

import { api, VAULT_ENDPOINTS } from '@/services/api';
import { getEncryptionKey } from '@/services/storage';
import { hexToBytes, bytesToHex } from '@/services/crypto';
import { useVaultStore } from '@/stores/vaultStore';
import { gcm } from '@noble/ciphers/aes.js';
import { randomBytes } from '@noble/ciphers/utils.js';
import { sha256 } from '@noble/hashes/sha2.js';
import type { DecryptedVaultItem } from '@/types/vault.types';
import { networkService } from '../network';
import { offlineQueueService, QueuedAction } from './offlineQueue';

// ================== Types ==================

export interface VaultData {
  items: DecryptedVaultItem[];
  folders: VaultFolder[];
  version: number;
  updatedAt: string;
}

export interface VaultFolder {
  id: string;
  name: string;
  parentId?: string;
  createdAt: string;
}

export interface EncryptionParams {
  algorithm: 'aes-256-gcm';
  iv: string;
  authTag: string;
}

export interface VaultBlob {
  blob: string;
  encryption: EncryptionParams;
  checksum: string;
  version: number;
}

export interface SyncResult {
  success: boolean;
  action: 'pulled' | 'pushed' | 'no-change' | 'conflict';
  version: number;
  error?: string;
}

export interface ConflictInfo {
  localVersion: number;
  serverVersion: number;
  localUpdatedAt: string;
  serverUpdatedAt: string;
}

// ================== Helper Functions ==================

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encrypt vault data with AES-256-GCM
 */
export function encryptVault(data: VaultData, key: Uint8Array): VaultBlob {
  const plaintext = JSON.stringify(data);
  const iv = randomBytes(12);
  
  const aes = gcm(key, iv);
  const ciphertext = aes.encrypt(new TextEncoder().encode(plaintext));
  
  const authTag = ciphertext.slice(-16);
  const encryptedData = ciphertext.slice(0, -16);
  
  const blob = uint8ArrayToBase64(encryptedData);
  const checksum = bytesToHex(sha256(new TextEncoder().encode(blob)));
  
  return {
    blob,
    encryption: {
      algorithm: 'aes-256-gcm',
      iv: uint8ArrayToBase64(iv),
      authTag: uint8ArrayToBase64(authTag),
    },
    checksum,
    version: data.version,
  };
}

/**
 * Decrypt vault blob with AES-256-GCM
 */
export function decryptVault(vault: VaultBlob, key: Uint8Array): VaultData {
  const iv = base64ToUint8Array(vault.encryption.iv);
  const authTag = base64ToUint8Array(vault.encryption.authTag);
  const encryptedData = base64ToUint8Array(vault.blob);
  
  const ciphertext = new Uint8Array(encryptedData.length + authTag.length);
  ciphertext.set(encryptedData);
  ciphertext.set(authTag, encryptedData.length);
  
  const aes = gcm(key, iv);
  const plaintext = aes.decrypt(ciphertext);
  
  const data = JSON.parse(new TextDecoder().decode(plaintext));
  return {
    ...data,
    version: vault.version,
  };
}

// ================== Sync Service ==================

class SyncService {
  private isSyncing = false;
  private networkUnsubscribe: (() => void) | null = null;
  private isInitialized = false;

  /**
   * Initialize sync service with network monitoring
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    // Initialize network service
    await networkService.initialize();

    // Initialize offline queue
    await offlineQueueService.initialize();

    // Set up auto-sync when network becomes available
    this.networkUnsubscribe = networkService.onNetworkAvailable(async () => {
      console.log('[SyncService] Network available, processing offline queue...');
      await this.processOfflineQueue();
      await this.sync();
    });

    // Set up queue completion callback
    offlineQueueService.setOnProcessComplete(async () => {
      console.log('[SyncService] Offline queue processed, syncing...');
    });

    this.isInitialized = true;
    console.log('[SyncService] Initialized');
  }

  /**
   * Cleanup sync service
   */
  cleanup(): void {
    if (this.networkUnsubscribe) {
      this.networkUnsubscribe();
      this.networkUnsubscribe = null;
    }
    networkService.cleanup();
    this.isInitialized = false;
  }

  /**
   * Check if online
   */
  isOnline(): boolean {
    return networkService.getIsConnected();
  }

  /**
   * Queue an action for offline processing
   */
  async queueAction(type: 'create' | 'update' | 'delete', itemId: string, data?: any): Promise<void> {
    await offlineQueueService.addAction(type, itemId, data);
  }

  /**
   * Get pending offline actions count
   */
  getPendingCount(): number {
    return offlineQueueService.getPendingCount();
  }

  /**
   * Process offline queue
   */
  async processOfflineQueue(): Promise<number> {
    return offlineQueueService.processQueue(async (action: QueuedAction) => {
      try {
        // Process based on action type
        // This is a simplified processor - actual implementation would
        // apply each action to the vault items before syncing
        console.log(`[SyncService] Processing offline action: ${action.type} for ${action.itemId}`);
        return true;
      } catch (error) {
        console.error('[SyncService] Failed to process action:', error);
        return false;
      }
    });
  }

  /**
   * Get encryption key from secure storage
   */
  private async getKey(): Promise<Uint8Array> {
    const keyHex = await getEncryptionKey();
    if (!keyHex) {
      throw new Error('Encryption key not found. Please login again.');
    }
    return hexToBytes(keyHex);
  }

  /**
   * Check if vault needs sync by comparing versions
   */
  async checkSyncStatus(): Promise<{
    needsSync: boolean;
    serverVersion: number;
    localVersion: number;
  }> {
    const localVersion = useVaultStore.getState().version;
    const localChecksum = useVaultStore.getState().localChecksum;

    try {
      const response = await api.get<{
        inSync: boolean;
        serverVersion?: number;
        serverChecksum?: string;
      }>(VAULT_ENDPOINTS.SYNC, {
        params: { version: localVersion, checksum: localChecksum },
      });

      if (response.success && response.data) {
        return {
          needsSync: !response.data.inSync,
          serverVersion: response.data.serverVersion || localVersion,
          localVersion,
        };
      }
    } catch (error) {
      console.error('[SyncService] Failed to check sync status:', error);
    }

    return { needsSync: false, serverVersion: localVersion, localVersion };
  }

  /**
   * Pull vault from server
   */
  async pullVault(): Promise<VaultData> {
    console.log('[SyncService] Pulling vault from server...');
    const key = await this.getKey();
    
    const response = await api.get<{ vault: VaultBlob }>(VAULT_ENDPOINTS.GET);
    
    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch vault');
    }
    
    const vaultData = decryptVault(response.data.vault, key);
    
    // Update store
    const store = useVaultStore.getState();
    store.setItems(vaultData.items);
    store.setFolders(vaultData.folders);
    store.setVersion(vaultData.version);
    store.setLocalChecksum(response.data.vault.checksum);
    store.setLastSyncTime(new Date().toISOString());
    
    console.log('[SyncService] Pulled vault, version:', vaultData.version);
    return vaultData;
  }

  /**
   * Push vault to server
   */
  async pushVault(): Promise<number> {
    console.log('[SyncService] Pushing vault to server...');
    const key = await this.getKey();
    const store = useVaultStore.getState();
    
    const vaultData: VaultData = {
      items: store.items,
      folders: store.folders,
      version: store.version + 1,
      updatedAt: new Date().toISOString(),
    };
    
    const encryptedVault = encryptVault(vaultData, key);
    
    const response = await api.put<{ version: number; updatedAt: string }>(
      VAULT_ENDPOINTS.UPDATE,
      {
        blob: encryptedVault.blob,
        encryption: encryptedVault.encryption,
        checksum: encryptedVault.checksum,
        expectedVersion: store.version,
      }
    );
    
    if (!response.success || !response.data) {
      if (response.error?.code === 'VERSION_CONFLICT') {
        throw new Error('VERSION_CONFLICT');
      }
      throw new Error(response.error?.message || 'Failed to save vault');
    }
    
    // Update store
    store.setVersion(response.data.version);
    store.setLocalChecksum(encryptedVault.checksum);
    store.setLastSyncTime(response.data.updatedAt);
    
    console.log('[SyncService] Pushed vault, new version:', response.data.version);
    return response.data.version;
  }

  /**
   * Perform full sync with conflict detection
   */
  async sync(): Promise<SyncResult> {
    if (this.isSyncing) {
      return { success: false, action: 'no-change', version: 0, error: 'Sync already in progress' };
    }

    // Check network connection
    if (!this.isOnline()) {
      console.log('[SyncService] Offline - sync skipped');
      return { 
        success: false, 
        action: 'no-change', 
        version: useVaultStore.getState().version, 
        error: 'No network connection' 
      };
    }

    this.isSyncing = true;
    const store = useVaultStore.getState();
    
    try {
      // Check sync status first
      const { needsSync, serverVersion, localVersion } = await this.checkSyncStatus();
      
      if (!needsSync) {
        console.log('[SyncService] Already in sync');
        return { success: true, action: 'no-change', version: localVersion };
      }

      // Determine sync action
      const hasLocalChanges = store.hasUnsyncedChanges;
      
      if (serverVersion > localVersion && !hasLocalChanges) {
        // Server has newer version, pull
        const vaultData = await this.pullVault();
        return { success: true, action: 'pulled', version: vaultData.version };
      }
      
      if (serverVersion <= localVersion && hasLocalChanges) {
        // Local has changes, push
        try {
          const newVersion = await this.pushVault();
          store.markAllSynced();
          return { success: true, action: 'pushed', version: newVersion };
        } catch (error) {
          if ((error as Error).message === 'VERSION_CONFLICT') {
            // Conflict detected - for now, server wins
            console.log('[SyncService] Conflict detected, pulling server version...');
            const vaultData = await this.pullVault();
            return { success: true, action: 'conflict', version: vaultData.version };
          }
          throw error;
        }
      }
      
      if (serverVersion > localVersion && hasLocalChanges) {
        // Both have changes - conflict
        console.log('[SyncService] Conflict: both local and server have changes');
        // For now, pull server version (server wins strategy)
        // TODO: Implement merge dialog for user to choose
        const vaultData = await this.pullVault();
        return { success: true, action: 'conflict', version: vaultData.version };
      }

      // Default: just pull
      const vaultData = await this.pullVault();
      return { success: true, action: 'pulled', version: vaultData.version };
      
    } catch (error) {
      console.error('[SyncService] Sync failed:', error);
      return {
        success: false,
        action: 'no-change',
        version: store.version,
        error: (error as Error).message,
      };
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Force pull from server (discards local changes)
   */
  async forcePull(): Promise<VaultData> {
    this.isSyncing = true;
    try {
      return await this.pullVault();
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Force push to server
   */
  async forcePush(): Promise<number> {
    this.isSyncing = true;
    try {
      const version = await this.pushVault();
      useVaultStore.getState().markAllSynced();
      return version;
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Check if currently syncing
   */
  getIsSyncing(): boolean {
    return this.isSyncing;
  }
}

export const syncService = new SyncService();
export default syncService;
