/**
 * Hook for managing tab connection lifecycle
 *
 * Handles:
 * - Initial connection to current tab's WebSocket
 * - Tab switching and reconnection
 * - Session handshake and registration
 * - Chat history loading
 */

import { useEffect, useState, useCallback } from 'react';
import type { BackgroundToSidepanelMessage, TabConnection } from '../../../types';

export interface UseTabConnectionResult {
  tabId: number | null;
  currentTabId: number | null;
  sessionId: string | null;
  sdkSessionId: string | null;
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
}

export function useTabConnection(): UseTabConnectionResult {
  const [currentTabId, setCurrentTabId] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sdkSessionId, setSdkSessionId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  /**
   * Connect to the current active tab
   */
  const connect = useCallback(async () => {
    try {
      // Get current active tab
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];

      if (!tab || !tab.id) {
        console.warn('[TabConnection] No active tab found');
        return;
      }

      console.log('[TabConnection] Connecting to tab:', tab.id);
      setCurrentTabId(tab.id);

      // Request connection from background worker
      chrome.runtime.sendMessage(
        {
          type: 'connect_tab',
          tabId: tab.id,
          pageUrl: tab.url,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            console.error('[TabConnection] Error connecting:', chrome.runtime.lastError.message);
            setIsConnected(false);
            return;
          }

          if (response?.success) {
            console.log('[TabConnection] Connected to tab:', tab.id);
            setIsConnected(true);
          } else {
            console.error('[TabConnection] Connection failed:', response?.error);
            setIsConnected(false);
          }
        }
      );
    } catch (err) {
      console.error('[TabConnection] Connection error:', err);
      setIsConnected(false);
    }
  }, []);

  /**
   * Disconnect from the current tab
   */
  const disconnect = useCallback(async () => {
    if (!currentTabId) return;

    console.log('[TabConnection] Disconnecting from tab:', currentTabId);

    chrome.runtime.sendMessage(
      {
        type: 'disconnect_tab',
        tabId: currentTabId,
      },
      () => {
        if (chrome.runtime.lastError) {
          console.error('[TabConnection] Error disconnecting:', chrome.runtime.lastError.message);
        }
      }
    );

    setIsConnected(false);
    setCurrentTabId(null);
    setSessionId(null);
    setSdkSessionId(null);
  }, [currentTabId]);

  /**
   * Handle messages from background script
   */
  useEffect(() => {
    const handleMessage = (message: BackgroundToSidepanelMessage) => {
      switch (message.type) {
        case 'connection_status':
          console.log('[TabConnection] Connection status:', message.status);
          setIsConnected(message.status === 'connected');
          break;

        case 'tab_switched':
          console.log('[TabConnection] Tab switched:', message.tabId);
          setCurrentTabId(message.tabId);
          setSessionId(message.sessionId);
          setSdkSessionId(message.sdkSessionId);
          break;

        case 'server_message':
          // Handle handshake acknowledgment
          if (message.message.type === 'handshake_ack') {
            console.log('[TabConnection] Handshake acknowledged, session_id:', message.message.session_id);
            setSessionId(message.message.session_id);
            setSdkSessionId(message.message.sdk_session_id || null);

            // Register tab-to-session mapping
            if (currentTabId) {
              chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs.length > 0) {
                  const tab = tabs[0];
                  chrome.runtime.sendMessage({
                    type: 'register_tab_session',
                    tabId: tab.id,
                    sessionId: message.message.session_id,
                    sdkSessionId: message.message.sdk_session_id || null,
                    pageUrl: tab.url,
                  });
                }
              });
            }
          }
          break;

        default:
          break;
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);

    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, [currentTabId]);

  /**
   * Auto-connect on mount
   */
  useEffect(() => {
    console.log('[TabConnection] Initializing...');
    connect();

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, []);

  return {
    tabId: currentTabId,
    currentTabId,
    sessionId,
    sdkSessionId,
    isConnected,
    connect,
    disconnect,
  };
}
