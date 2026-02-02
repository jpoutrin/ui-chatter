/**
 * Tests for useToolActivity hook
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useToolActivity } from '../src/pages/sidepanel-v2/hooks/useToolActivity';
import type { ToolActivityMessage } from '../src/types';

const mockToolActivity: ToolActivityMessage = {
  type: 'tool_activity',
  tool_id: 'tool-123',
  tool_name: 'Edit',
  status: 'executing',
  input_summary: 'Editing file.ts',
  input: { file: 'file.ts', content: 'new content' },
  timestamp: Date.now(),
};

describe('useToolActivity', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('initializes with empty tools map', () => {
    const { result } = renderHook(() => useToolActivity());
    expect(result.current.tools.size).toBe(0);
  });

  it('adds tool activity when message received', async () => {
    const { result } = renderHook(() => useToolActivity());

    // Get the message listener
    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    // Simulate tool activity message
    act(() => {
      messageListener({
        type: 'server_message',
        message: mockToolActivity,
      });
    });

    await waitFor(() => {
      expect(result.current.tools.size).toBe(1);
      const tool = result.current.tools.get('tool-123');
      expect(tool).toBeDefined();
      expect(tool?.name).toBe('Edit');
      expect(tool?.status).toBe('executing');
    });
  });

  it('updates existing tool when status changes', async () => {
    const { result } = renderHook(() => useToolActivity());

    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    // Add tool
    act(() => {
      messageListener({
        type: 'server_message',
        message: mockToolActivity,
      });
    });

    await waitFor(() => {
      expect(result.current.tools.get('tool-123')?.status).toBe('executing');
    });

    // Update tool status
    act(() => {
      messageListener({
        type: 'server_message',
        message: {
          ...mockToolActivity,
          status: 'completed',
          output_summary: 'File updated successfully',
          duration_ms: 1500,
        },
      });
    });

    await waitFor(() => {
      const tool = result.current.tools.get('tool-123');
      expect(tool?.status).toBe('completed');
      expect(tool?.outputSummary).toBe('File updated successfully');
      expect(tool?.durationMs).toBe(1500);
    });
  });

  it('handles multiple tools', async () => {
    const { result } = renderHook(() => useToolActivity());

    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    // Add first tool
    act(() => {
      messageListener({
        type: 'server_message',
        message: mockToolActivity,
      });
    });

    // Add second tool
    act(() => {
      messageListener({
        type: 'server_message',
        message: {
          ...mockToolActivity,
          tool_id: 'tool-456',
          tool_name: 'Read',
          status: 'pending',
        },
      });
    });

    await waitFor(() => {
      expect(result.current.tools.size).toBe(2);
      expect(result.current.tools.has('tool-123')).toBe(true);
      expect(result.current.tools.has('tool-456')).toBe(true);
    });
  });

  it('clears completed tools', async () => {
    const { result } = renderHook(() => useToolActivity());

    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    // Add completed tool
    act(() => {
      messageListener({
        type: 'server_message',
        message: {
          ...mockToolActivity,
          status: 'completed',
        },
      });
    });

    // Add executing tool
    act(() => {
      messageListener({
        type: 'server_message',
        message: {
          ...mockToolActivity,
          tool_id: 'tool-456',
          status: 'executing',
        },
      });
    });

    await waitFor(() => {
      expect(result.current.tools.size).toBe(2);
    });

    // Clear completed
    act(() => {
      result.current.clearCompleted();
    });

    expect(result.current.tools.size).toBe(1);
    expect(result.current.tools.has('tool-456')).toBe(true);
    expect(result.current.tools.has('tool-123')).toBe(false);
  });

  it('clears all tools', async () => {
    const { result } = renderHook(() => useToolActivity());

    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    // Add multiple tools
    act(() => {
      messageListener({
        type: 'server_message',
        message: mockToolActivity,
      });
    });

    act(() => {
      messageListener({
        type: 'server_message',
        message: {
          ...mockToolActivity,
          tool_id: 'tool-456',
        },
      });
    });

    await waitFor(() => {
      expect(result.current.tools.size).toBe(2);
    });

    // Clear all
    act(() => {
      result.current.clearAll();
    });

    expect(result.current.tools.size).toBe(0);
  });

  it('removes listener on unmount', () => {
    const { unmount } = renderHook(() => useToolActivity());

    unmount();

    expect(global.chrome.runtime.onMessage.removeListener).toHaveBeenCalled();
  });
});
