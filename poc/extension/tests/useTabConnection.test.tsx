/**
 * Tests for useTabConnection hook
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useTabConnection } from '../src/pages/sidepanel-v2/hooks/useTabConnection';

describe('useTabConnection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('initializes with null values', () => {
    const { result } = renderHook(() => useTabConnection());

    expect(result.current.currentTabId).toBeNull();
    expect(result.current.sessionId).toBeNull();
    expect(result.current.sdkSessionId).toBeNull();
    expect(result.current.isConnected).toBe(false);
  });

  it('connects to current tab on mount', async () => {
    const mockTabs = [{ id: 123, url: 'https://example.com' }];
    (global.chrome.tabs.query as jest.Mock).mockResolvedValue(mockTabs);

    const { result } = renderHook(() => useTabConnection());

    await waitFor(() => {
      expect(global.chrome.tabs.query).toHaveBeenCalledWith({
        active: true,
        currentWindow: true,
      });
    });

    await waitFor(() => {
      expect(global.chrome.runtime.sendMessage).toHaveBeenCalledWith(
        {
          type: 'connect_tab',
          tabId: 123,
          pageUrl: 'https://example.com',
        },
        expect.any(Function)
      );
    });
  });

  it('updates connection status on successful connection', async () => {
    const mockTabs = [{ id: 123, url: 'https://example.com' }];
    (global.chrome.tabs.query as jest.Mock).mockResolvedValue(mockTabs);

    // Mock successful response
    (global.chrome.runtime.sendMessage as jest.Mock).mockImplementation(
      (message: any, callback?: (response?: any) => void) => {
        if (callback && message.type === 'connect_tab') {
          callback({ success: true });
        }
      }
    );

    const { result } = renderHook(() => useTabConnection());

    await waitFor(() => {
      expect(result.current.currentTabId).toBe(123);
    });

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true);
    });
  });

  it('handles connection failure', async () => {
    const mockTabs = [{ id: 123, url: 'https://example.com' }];
    (global.chrome.tabs.query as jest.Mock).mockResolvedValue(mockTabs);

    // Mock failed response
    (global.chrome.runtime.sendMessage as jest.Mock).mockImplementation(
      (message: any, callback?: (response?: any) => void) => {
        if (callback && message.type === 'connect_tab') {
          callback({ success: false, error: 'Connection failed' });
        }
      }
    );

    const { result } = renderHook(() => useTabConnection());

    await waitFor(() => {
      expect(result.current.currentTabId).toBe(123);
    });

    await waitFor(() => {
      expect(result.current.isConnected).toBe(false);
    });
  });

  it('handles handshake_ack message', async () => {
    const { result } = renderHook(() => useTabConnection());

    // Get the message listener
    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    const mockTabs = [{ id: 123, url: 'https://example.com' }];
    (global.chrome.tabs.query as jest.Mock).mockResolvedValue(mockTabs);

    // Simulate handshake_ack message
    act(() => {
      messageListener({
        type: 'server_message',
        message: {
          type: 'handshake_ack',
          session_id: 'sess_123',
          sdk_session_id: 'sdk_456',
        },
      });
    });

    await waitFor(() => {
      expect(result.current.sessionId).toBe('sess_123');
      expect(result.current.sdkSessionId).toBe('sdk_456');
    });
  });

  it('handles tab_switched message', async () => {
    const { result } = renderHook(() => useTabConnection());

    // Get the message listener
    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    // Simulate tab_switched message
    act(() => {
      messageListener({
        type: 'tab_switched',
        tabId: 456,
        sessionId: 'new_sess',
        sdkSessionId: 'new_sdk',
      });
    });

    await waitFor(() => {
      expect(result.current.currentTabId).toBe(456);
      expect(result.current.sessionId).toBe('new_sess');
      expect(result.current.sdkSessionId).toBe('new_sdk');
    });
  });

  it('handles connection_status message', async () => {
    const { result } = renderHook(() => useTabConnection());

    // Get the message listener
    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    // Simulate connected status
    act(() => {
      messageListener({
        type: 'connection_status',
        status: 'connected',
        tabId: 123,
      });
    });

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true);
    });

    // Simulate disconnected status
    act(() => {
      messageListener({
        type: 'connection_status',
        status: 'disconnected',
        tabId: 123,
      });
    });

    await waitFor(() => {
      expect(result.current.isConnected).toBe(false);
    });
  });

  it('disconnects on unmount', async () => {
    const mockTabs = [{ id: 123, url: 'https://example.com' }];
    (global.chrome.tabs.query as jest.Mock).mockResolvedValue(mockTabs);

    const { unmount } = renderHook(() => useTabConnection());

    await waitFor(() => {
      expect(global.chrome.runtime.sendMessage).toHaveBeenCalled();
    });

    unmount();

    expect(global.chrome.runtime.onMessage.removeListener).toHaveBeenCalled();
  });

  it('can manually disconnect', async () => {
    const mockTabs = [{ id: 123, url: 'https://example.com' }];
    (global.chrome.tabs.query as jest.Mock).mockResolvedValue(mockTabs);

    const { result } = renderHook(() => useTabConnection());

    await waitFor(() => {
      expect(result.current.currentTabId).toBe(123);
    });

    // Manually disconnect
    act(() => {
      result.current.disconnect();
    });

    await waitFor(() => {
      expect(result.current.isConnected).toBe(false);
      expect(result.current.currentTabId).toBeNull();
      expect(result.current.sessionId).toBeNull();
    });
  });
});
