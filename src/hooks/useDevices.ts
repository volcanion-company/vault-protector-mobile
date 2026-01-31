/**
 * @file useDevices Hook - Device management
 * @description Custom hook for managing devices with API integration
 * 
 * Backend API:
 * - GET /devices - List all devices
 * - PATCH /devices/:id - Update device name
 * - DELETE /devices/:id - Delete device (revokes all its sessions)
 * - POST /devices/:id/trust - Mark device as trusted
 */

import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, DEVICE_ENDPOINTS } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import type { Device, DeviceListResponse, UpdateDeviceResponse } from '@/types/device.types';

// Query keys
export const DEVICE_QUERY_KEYS = {
  all: ['devices'] as const,
  list: () => [...DEVICE_QUERY_KEYS.all, 'list'] as const,
};

interface DevicesResponse {
  devices: Device[];
}

export function useDevices() {
  const queryClient = useQueryClient();
  const { deviceId: currentDeviceId } = useAuthStore();

  // ================== Fetch Devices ==================
  const {
    data: devicesData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: DEVICE_QUERY_KEYS.list(),
    queryFn: async (): Promise<Device[]> => {
      const response = await api.get<DevicesResponse>(DEVICE_ENDPOINTS.LIST);
      
      if (!response.success || !response.data) {
        throw new Error(response.error?.message || 'Failed to fetch devices');
      }

      // Mark current device (backend already deduplicates by name + platform)
      return response.data.devices.map(device => ({
        ...device,
        isCurrent: device.id === currentDeviceId,
      }));
    },
  });

  // ================== Update Device Name ==================
  const updateDeviceMutation = useMutation({
    mutationFn: async ({ deviceId, name }: { deviceId: string; name: string }) => {
      const response = await api.patch<UpdateDeviceResponse>(
        DEVICE_ENDPOINTS.UPDATE(deviceId),
        { name }
      );

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to update device');
      }

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEVICE_QUERY_KEYS.list() });
    },
  });

  // ================== Delete Device ==================
  const deleteDeviceMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      const response = await api.delete(DEVICE_ENDPOINTS.DELETE(deviceId));

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to delete device');
      }

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEVICE_QUERY_KEYS.list() });
    },
  });

  // ================== Trust Device ==================
  const trustDeviceMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      const response = await api.post(DEVICE_ENDPOINTS.TRUST(deviceId));

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to trust device');
      }

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEVICE_QUERY_KEYS.list() });
    },
  });

  // ================== Cleanup Duplicates ==================
  const cleanupMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post<{ deletedCount: number }>(DEVICE_ENDPOINTS.CLEANUP);

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to cleanup devices');
      }

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEVICE_QUERY_KEYS.list() });
    },
  });

  // ================== Helpers ==================
  const devices = devicesData || [];
  const currentDevice = devices.find(d => d.isCurrent) || null;

  const updateDevice = useCallback(
    (deviceId: string, name: string) => updateDeviceMutation.mutateAsync({ deviceId, name }),
    [updateDeviceMutation]
  );

  const deleteDevice = useCallback(
    (deviceId: string) => deleteDeviceMutation.mutateAsync(deviceId),
    [deleteDeviceMutation]
  );

  const trustDevice = useCallback(
    (deviceId: string) => trustDeviceMutation.mutateAsync(deviceId),
    [trustDeviceMutation]
  );

  const cleanupDuplicates = useCallback(
    () => cleanupMutation.mutateAsync(),
    [cleanupMutation]
  );

  return {
    // Data
    devices,
    currentDevice,
    
    // State
    isLoading,
    error: error as Error | null,
    
    // Actions
    updateDevice,
    deleteDevice,
    trustDevice,
    cleanupDuplicates,
    refetch,
    
    // Mutation states
    isUpdating: updateDeviceMutation.isPending,
    isDeleting: deleteDeviceMutation.isPending,
    isTrusting: trustDeviceMutation.isPending,
    isCleaning: cleanupMutation.isPending,
  };
}
