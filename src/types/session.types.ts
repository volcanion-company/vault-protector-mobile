/**
 * @file Session Types
 * @description Type definitions for session management
 */

import type { DevicePlatform } from './device.types';

export interface SessionDevice {
  id: string;
  name: string;
  platform: DevicePlatform;
}

export interface Session {
  id: string;
  device: SessionDevice;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  lastActivityAt: string;
  isCurrent: boolean;
}

export interface SessionListResponse {
  sessions: Session[];
}

export interface RevokeSessionResponse {
  success: boolean;
  message: string;
}

export interface RevokeAllSessionsResponse {
  success: boolean;
  message: string;
  revokedCount: number;
}
