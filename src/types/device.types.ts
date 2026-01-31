/**
 * @file Device Types
 * @description Type definitions for device management
 */

export type DevicePlatform = 'ios' | 'android' | 'web' | 'desktop';

export interface Device {
  id: string;
  name: string;
  platform: DevicePlatform;
  trusted: boolean;
  lastSeenAt: string;
  lastIpAddress: string;
  createdAt: string;
  isCurrent?: boolean;
}

export interface DeviceListResponse {
  devices: Device[];
}

export interface UpdateDeviceRequest {
  name: string;
}

export interface UpdateDeviceResponse {
  device: Device;
}
