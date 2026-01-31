/**
 * @file Network Service
 * @description Service for network connectivity detection and monitoring
 */

import NetInfo, { NetInfoState, NetInfoSubscription } from '@react-native-community/netinfo';

type NetworkListener = (isConnected: boolean, isWifi: boolean) => void;

class NetworkService {
  private static instance: NetworkService;
  private isConnected: boolean = true;
  private isWifi: boolean = false;
  private listeners: Set<NetworkListener> = new Set();
  private subscription: NetInfoSubscription | null = null;

  private constructor() {}

  public static getInstance(): NetworkService {
    if (!NetworkService.instance) {
      NetworkService.instance = new NetworkService();
    }
    return NetworkService.instance;
  }

  /**
   * Initialize network monitoring
   */
  public async initialize(): Promise<void> {
    // Get initial state
    const state = await NetInfo.fetch();
    this.updateState(state);

    // Subscribe to changes
    this.subscription = NetInfo.addEventListener((state) => {
      this.updateState(state);
    });
  }

  /**
   * Cleanup network monitoring
   */
  public cleanup(): void {
    if (this.subscription) {
      this.subscription();
      this.subscription = null;
    }
  }

  /**
   * Update internal state and notify listeners
   */
  private updateState(state: NetInfoState): void {
    const wasConnected = this.isConnected;
    this.isConnected = state.isConnected ?? false;
    this.isWifi = state.type === 'wifi';

    // Notify listeners if connection status changed
    if (wasConnected !== this.isConnected) {
      this.notifyListeners();
    }
  }

  /**
   * Notify all listeners of state change
   */
  private notifyListeners(): void {
    this.listeners.forEach((listener) => {
      listener(this.isConnected, this.isWifi);
    });
  }

  /**
   * Check if currently connected to network
   */
  public getIsConnected(): boolean {
    return this.isConnected;
  }

  /**
   * Check if currently connected via WiFi
   */
  public getIsWifi(): boolean {
    return this.isWifi;
  }

  /**
   * Check current network status
   */
  public async checkConnection(): Promise<{ isConnected: boolean; isWifi: boolean }> {
    const state = await NetInfo.fetch();
    return {
      isConnected: state.isConnected ?? false,
      isWifi: state.type === 'wifi',
    };
  }

  /**
   * Subscribe to network state changes
   */
  public subscribe(listener: NetworkListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Execute callback when network becomes available
   */
  public onNetworkAvailable(callback: () => void): () => void {
    const listener: NetworkListener = (isConnected) => {
      if (isConnected) {
        callback();
      }
    };
    return this.subscribe(listener);
  }
}

export const networkService = NetworkService.getInstance();
