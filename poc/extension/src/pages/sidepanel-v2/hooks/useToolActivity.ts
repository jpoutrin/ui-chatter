/**
 * Hook for managing tool activity tracking
 *
 * Handles:
 * - Listening for tool_activity messages
 * - Maintaining map of active tools by tool_id
 * - Tracking tool state transitions (pending → executing → completed/failed)
 * - Clearing completed tools
 */

import { useState, useEffect, useCallback } from 'react';
import type { BackgroundToSidepanelMessage, ToolActivityMessage } from '../../../types';

export type ToolStatus = 'pending' | 'executing' | 'completed' | 'failed';

export interface ToolActivity {
  id: string;
  name: string;
  status: ToolStatus;
  inputSummary: string;
  input?: Record<string, unknown>;
  outputSummary?: string;
  output?: unknown;
  durationMs?: number;
  timestamp: number;
}

export interface UseToolActivityResult {
  tools: Map<string, ToolActivity>;
  clearCompleted: () => void;
  clearFailed: () => void;
  dismissTool: (toolId: string) => void;
  clearAll: () => void;
}

export function useToolActivity(): UseToolActivityResult {
  const [tools, setTools] = useState<Map<string, ToolActivity>>(new Map());

  // Listen for tool activity messages
  useEffect(() => {
    const handleMessage = (message: BackgroundToSidepanelMessage) => {
      if (message.type === 'server_message' && message.message.type === 'tool_activity') {
        handleToolActivity(message.message);
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);

    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  const handleToolActivity = useCallback((message: ToolActivityMessage) => {
    console.log('[ToolActivity] Received:', message);

    setTools((prev) => {
      const newTools = new Map(prev);

      newTools.set(message.tool_id, {
        id: message.tool_id,
        name: message.tool_name,
        status: message.status as ToolStatus,
        inputSummary: message.input_summary || '',
        input: message.input,
        outputSummary: message.output_summary,
        output: message.output,
        durationMs: message.duration_ms || message.duration,
        timestamp: message.timestamp || Date.now(),
      });

      return newTools;
    });
  }, []);

  const clearCompleted = useCallback(() => {
    setTools((prev) => {
      const newTools = new Map(prev);
      for (const [id, tool] of newTools.entries()) {
        if (tool.status === 'completed') {
          newTools.delete(id);
        }
      }
      return newTools;
    });
  }, []);

  const clearFailed = useCallback(() => {
    setTools((prev) => {
      const newTools = new Map(prev);
      for (const [id, tool] of newTools.entries()) {
        if (tool.status === 'failed') {
          newTools.delete(id);
        }
      }
      return newTools;
    });
  }, []);

  const dismissTool = useCallback((toolId: string) => {
    setTools((prev) => {
      const newTools = new Map(prev);
      newTools.delete(toolId);
      return newTools;
    });
  }, []);

  const clearAll = useCallback(() => {
    setTools(new Map());
  }, []);

  return {
    tools,
    clearCompleted,
    clearFailed,
    dismissTool,
    clearAll,
  };
}
