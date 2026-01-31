/**
 * @file useSessions Hook - Session management
 * @description Custom hook for managing active sessions with API integration
 * 
 * Backend API:
 * - GET /sessions - List all active sessions
 * - DELETE /sessions/:id - Revoke a specific session
 * - DELETE /sessions/revoke-all - Revoke all sessions except current
 */

import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, SESSION_ENDPOINTS } from '@/services/api';
import type { Session, SessionListResponse, RevokeAllSessionsResponse } from '@/types/session.types';

// Query keys
export const SESSION_QUERY_KEYS = {
  all: ['sessions'] as const,
  list: () => [...SESSION_QUERY_KEYS.all, 'list'] as const,
};

interface SessionsResponse {
  sessions: Session[];
}

export function useSessions() {
  const queryClient = useQueryClient();

  // ================== Fetch Sessions ==================
  const {
    data: sessionsData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: SESSION_QUERY_KEYS.list(),
    queryFn: async (): Promise<Session[]> => {
      const response = await api.get<SessionsResponse>(SESSION_ENDPOINTS.LIST);
      
      if (!response.success || !response.data) {
        throw new Error(response.error?.message || 'Failed to fetch sessions');
      }

      return response.data.sessions;
    },
  });

  // ================== Revoke Session ==================
  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await api.delete(SESSION_ENDPOINTS.REVOKE(sessionId));

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to revoke session');
      }

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEYS.list() });
    },
  });

  // ================== Revoke All Other Sessions ==================
  const revokeAllMutation = useMutation({
    mutationFn: async () => {
      const response = await api.delete<RevokeAllSessionsResponse>(SESSION_ENDPOINTS.REVOKE_ALL);

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to revoke sessions');
      }

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEYS.list() });
    },
  });

  // ================== Helpers ==================
  const sessions = sessionsData || [];
  const currentSession = sessions.find(s => s.isCurrent) || null;
  const otherSessions = sessions.filter(s => !s.isCurrent);

  const revokeSession = useCallback(
    (sessionId: string) => revokeSessionMutation.mutateAsync(sessionId),
    [revokeSessionMutation]
  );

  const revokeAllOtherSessions = useCallback(
    () => revokeAllMutation.mutateAsync(),
    [revokeAllMutation]
  );

  return {
    // Data
    sessions,
    currentSession,
    otherSessions,
    
    // State
    isLoading,
    error: error as Error | null,
    
    // Actions
    revokeSession,
    revokeAllOtherSessions,
    refetch,
    
    // Mutation states
    isRevoking: revokeSessionMutation.isPending,
    isRevokingAll: revokeAllMutation.isPending,
  };
}
