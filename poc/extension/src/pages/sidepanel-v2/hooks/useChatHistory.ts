/**
 * Hook for loading chat history from backend
 *
 * Fetches messages from the backend API and loads them into assistant-ui's runtime
 */

import { useState, useCallback } from 'react';
import type { AssistantRuntime } from '@assistant-ui/react';
import type { ChatHistoryResponse, BackendMessage } from '../../../types';
import { prepareMessagesForThread } from '../utils/messageUtils';

const BACKEND_URL = 'http://localhost:3456';

export interface UseChatHistoryResult {
  loadHistory: (sessionId: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export function useChatHistory(runtime: AssistantRuntime | null): UseChatHistoryResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(
    async (sessionId: string) => {
      if (!runtime) {
        console.warn('[CHAT HISTORY] Runtime not available, skipping history load');
        return;
      }

      if (!sessionId) {
        console.warn('[CHAT HISTORY] No session ID provided');
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        console.log('[CHAT HISTORY] Fetching messages for session:', sessionId);

        const response = await fetch(`${BACKEND_URL}/sessions/${sessionId}/messages`);

        if (!response.ok) {
          throw new Error(`Failed to fetch chat history: ${response.status} ${response.statusText}`);
        }

        const data: ChatHistoryResponse = await response.json();
        const messages = data.messages || [];

        console.log('[CHAT HISTORY] Received', messages.length, 'messages from backend');

        // Transform and filter messages
        const threadMessages = prepareMessagesForThread(messages);

        console.log('[CHAT HISTORY] Prepared', threadMessages.length, 'valid messages for thread');

        // Load messages into assistant-ui runtime
        if (threadMessages.length > 0) {
          // Switch to new thread with initial messages
          runtime.switchToNewThread();

          // Append all messages
          for (const message of threadMessages) {
            runtime.thread.append(message);
          }
          console.log('[CHAT HISTORY] Successfully loaded history into thread');
        } else {
          // Empty history - start fresh thread
          runtime.switchToNewThread();
          console.log('[CHAT HISTORY] No messages to load, started fresh thread');
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error loading chat history';
        console.error('[CHAT HISTORY] Error loading history:', errorMessage, err);
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [runtime]
  );

  return {
    loadHistory,
    isLoading,
    error,
  };
}
