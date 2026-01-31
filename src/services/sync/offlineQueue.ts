/**
 * @file Offline Queue Service
 * @description Queue vault changes when offline and process when back online
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { networkService } from '../network';

export type QueuedActionType = 'create' | 'update' | 'delete';

export interface QueuedAction {
  id: string;
  type: QueuedActionType;
  itemId: string;
  data?: any;
  timestamp: number;
}

const QUEUE_STORAGE_KEY = '@vault_offline_queue';

class OfflineQueueService {
  private static instance: OfflineQueueService;
  private queue: QueuedAction[] = [];
  private isProcessing: boolean = false;
  private onProcessComplete?: () => Promise<void>;

  private constructor() {}

  public static getInstance(): OfflineQueueService {
    if (!OfflineQueueService.instance) {
      OfflineQueueService.instance = new OfflineQueueService();
    }
    return OfflineQueueService.instance;
  }

  /**
   * Initialize the queue from storage
   */
  public async initialize(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
      if (stored) {
        this.queue = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load offline queue:', error);
      this.queue = [];
    }
  }

  /**
   * Set callback for when queue processing is complete
   */
  public setOnProcessComplete(callback: () => Promise<void>): void {
    this.onProcessComplete = callback;
  }

  /**
   * Add action to queue
   */
  public async addAction(
    type: QueuedActionType,
    itemId: string,
    data?: any
  ): Promise<void> {
    const action: QueuedAction = {
      id: `${Date.now()}_${Math.random().toString(36).substring(7)}`,
      type,
      itemId,
      data,
      timestamp: Date.now(),
    };

    // Check if we already have an action for this item
    const existingIndex = this.queue.findIndex((a) => a.itemId === itemId);
    
    if (existingIndex !== -1) {
      const existing = this.queue[existingIndex];
      
      // Handle action merging
      if (existing.type === 'create' && type === 'update') {
        // Create + Update = Create with new data
        this.queue[existingIndex] = { ...action, type: 'create' };
      } else if (existing.type === 'create' && type === 'delete') {
        // Create + Delete = Remove from queue (never synced)
        this.queue.splice(existingIndex, 1);
      } else if (existing.type === 'update' && type === 'delete') {
        // Update + Delete = Delete
        this.queue[existingIndex] = action;
      } else {
        // Other cases: replace with new action
        this.queue[existingIndex] = action;
      }
    } else {
      this.queue.push(action);
    }

    await this.saveQueue();
  }

  /**
   * Save queue to storage
   */
  private async saveQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(this.queue));
    } catch (error) {
      console.error('Failed to save offline queue:', error);
    }
  }

  /**
   * Get pending actions count
   */
  public getPendingCount(): number {
    return this.queue.length;
  }

  /**
   * Check if there are pending actions
   */
  public hasPendingActions(): boolean {
    return this.queue.length > 0;
  }

  /**
   * Get all pending actions
   */
  public getActions(): QueuedAction[] {
    return [...this.queue];
  }

  /**
   * Clear a specific action from queue
   */
  public async removeAction(actionId: string): Promise<void> {
    this.queue = this.queue.filter((a) => a.id !== actionId);
    await this.saveQueue();
  }

  /**
   * Clear all actions from queue
   */
  public async clearQueue(): Promise<void> {
    this.queue = [];
    await this.saveQueue();
  }

  /**
   * Process queue when online
   * @param processor - Function to process each action
   * @returns Number of successfully processed actions
   */
  public async processQueue(
    processor: (action: QueuedAction) => Promise<boolean>
  ): Promise<number> {
    if (this.isProcessing) {
      return 0;
    }

    const { isConnected } = await networkService.checkConnection();
    if (!isConnected) {
      return 0;
    }

    this.isProcessing = true;
    let successCount = 0;
    const failedActions: QueuedAction[] = [];

    // Sort by timestamp to process in order
    const sortedQueue = [...this.queue].sort((a, b) => a.timestamp - b.timestamp);

    for (const action of sortedQueue) {
      try {
        const success = await processor(action);
        if (success) {
          successCount++;
        } else {
          failedActions.push(action);
        }
      } catch (error) {
        console.error(`Failed to process action ${action.id}:`, error);
        failedActions.push(action);
      }
    }

    // Update queue with only failed actions
    this.queue = failedActions;
    await this.saveQueue();

    this.isProcessing = false;

    // Call completion callback if all actions processed
    if (this.queue.length === 0 && this.onProcessComplete) {
      try {
        await this.onProcessComplete();
      } catch (error) {
        console.error('Failed to run process complete callback:', error);
      }
    }

    return successCount;
  }

  /**
   * Check if currently processing queue
   */
  public getIsProcessing(): boolean {
    return this.isProcessing;
  }
}

export const offlineQueueService = OfflineQueueService.getInstance();
