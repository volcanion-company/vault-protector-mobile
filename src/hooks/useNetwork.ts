/**
 * @file useNetwork Hook
 * @description Hook for network connectivity status
 */

import { useState, useEffect, useCallback } from 'react';
import { networkService } from '@/services/network';

interface UseNetworkReturn {
  isConnected: boolean;
  isWifi: boolean;
  refresh: () => Promise<void>;
}

export function useNetwork(): UseNetworkReturn {
  const [isConnected, setIsConnected] = useState(true);
  const [isWifi, setIsWifi] = useState(false);

  useEffect(() => {
    // Get initial state
    networkService.checkConnection().then(({ isConnected, isWifi }) => {
      setIsConnected(isConnected);
      setIsWifi(isWifi);
    });

    // Subscribe to changes
    const unsubscribe = networkService.subscribe((connected, wifi) => {
      setIsConnected(connected);
      setIsWifi(wifi);
    });

    return unsubscribe;
  }, []);

  const refresh = useCallback(async () => {
    const { isConnected, isWifi } = await networkService.checkConnection();
    setIsConnected(isConnected);
    setIsWifi(isWifi);
  }, []);

  return { isConnected, isWifi, refresh };
}

export default useNetwork;
