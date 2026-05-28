/**
 * React hook for WebSocket runtime with assistant-ui
 *
 * Integrates our WebSocketRuntime with assistant-ui's runtime system
 */

import { useMemo, useCallback, useRef } from 'react';
import { useLocalRuntime, type ChatModelAdapter } from '@assistant-ui/react';
import { WebSocketRuntime } from '../runtime/WebSocketRuntime';
import type {
  ThinkingMessage,
  ToolActivityMessage,
  BackgroundToSidepanelMessage,
  CapturedElement,
} from '../../../types';

export interface UseWebSocketRuntimeConfig {
  elementContext?: CapturedElement | null;
  onThinking?: (content: string, done: boolean) => void;
  onToolActivity?: (activity: ToolActivityMessage) => void;
  onError?: (error: string) => void;
}

export function useWebSocketRuntime(config: UseWebSocketRuntimeConfig = {}) {
  // Use ref to store latest config values so adapter can access current values
  const configRef = useRef(config);
  configRef.current = config;

  // Create WebSocket runtime instance ONCE (no dependencies)
  const wsRuntime = useMemo(() => {
    console.log('[useWebSocketRuntime] Creating WebSocketRuntime instance');
    return new WebSocketRuntime({});
  }, []);

  // Create ChatModelAdapter using async generator for streaming
  // CRITICAL: Empty dependencies array - create adapter ONCE
  // We access config values at runtime, not at memoization time
  const adapter: ChatModelAdapter = useMemo(
    () => ({
      async *run(options) {
        console.log('[useWebSocketRuntime] run() called with options:', options);
        const { messages, abortSignal } = options;

        console.log('[useWebSocketRuntime] Messages:', messages);

        // Get the last user message
        const lastMessage = messages[messages.length - 1];
        console.log('[useWebSocketRuntime] Last message:', lastMessage);

        if (!lastMessage || lastMessage.role !== 'user') {
          throw new Error('No user message to send');
        }

        // Extract text content
        const content = lastMessage.content;
        const textParts = content.filter((c) => c.type === 'text');
        const textContent = textParts.map((c) => (c as any).text).join('\n');

        // Stream response chunks using async generator
        let accumulated = '';
        let cleanup: (() => void) | null = null;
        let notifyNewContent: (() => void) | null = null;

        // Set up listener BEFORE sending message to avoid race condition
        const streamComplete = new Promise<void>((resolve, reject) => {
          // Handle abort signal
          if (abortSignal) {
            abortSignal.addEventListener('abort', () => {
              wsRuntime.cancelRequest();
              reject(new Error('Request aborted'));
            });
          }

          // Listen for response chunks
          cleanup = wsRuntime.addListener((message: BackgroundToSidepanelMessage) => {
            console.log('[useWebSocketRuntime] Received message:', message.type);

            if (message.type === 'server_message') {
              const serverMsg = message.message;
              console.log('[useWebSocketRuntime] Server message type:', serverMsg.type);

              if (serverMsg.type === 'response_chunk') {
                accumulated += serverMsg.content;
                console.log('[useWebSocketRuntime] Accumulated:', accumulated.length, 'chars');

                // Notify waiting generator that new content is available
                if (notifyNewContent) {
                  notifyNewContent();
                  notifyNewContent = null;
                }

                // If done, complete the stream
                if (serverMsg.done) {
                  console.log('[useWebSocketRuntime] Stream complete');
                  cleanup?.();
                  resolve();
                }
              } else if (serverMsg.type === 'error') {
                cleanup?.();
                reject(new Error(serverMsg.message));
              } else if (serverMsg.type === 'thinking' && configRef.current.onThinking) {
                // Call thinking callback if provided
                configRef.current.onThinking(serverMsg.content, serverMsg.done);
              } else if (serverMsg.type === 'tool_activity' && configRef.current.onToolActivity) {
                // Call tool activity callback if provided
                configRef.current.onToolActivity(serverMsg as ToolActivityMessage);
              }
            }
          });
        });

        // Send message to backend AFTER listener is set up
        // Use configRef.current to get latest element context
        try {
          console.log('[useWebSocketRuntime] Sending message:', textContent);
          console.log('[useWebSocketRuntime] Element context:', configRef.current.elementContext);
          await wsRuntime.sendMessage(textContent, null, configRef.current.elementContext || null);
        } catch (error) {
          // Clean up listener on error
          cleanup?.();

          // If send fails (e.g., backend not running), yield error message
          console.error('[useWebSocketRuntime] Failed to send message:', error);

          // Call error callback if provided
          if (configRef.current.onError) {
            configRef.current.onError(error instanceof Error ? error.message : String(error));
          }

          yield {
            content: [
              {
                type: 'text' as const,
                text: '❌ Failed to send message. Please ensure the UI Chatter backend service is running:\n\n```bash\ncd service\nuv run ui-chatter\n```',
              },
            ],
            status: { type: 'complete', reason: 'stop' },
          };
          return;
        }

        // Yield chunks as they arrive using event-driven approach
        let lastYielded = 0;

        console.log('[useWebSocketRuntime] Starting event-driven streaming');

        try {
          while (true) {
            // Check if there's new content to yield
            if (accumulated.length > lastYielded) {
              const newContent = accumulated.slice(lastYielded);
              console.log('[useWebSocketRuntime] YIELDING incremental chunk:', newContent.length, 'chars');

              yield {
                content: [{ type: 'text' as const, text: newContent }],
                status: { type: 'running' },
              };

              lastYielded = accumulated.length;
            }

            // Wait for either new content or stream completion
            const nextContent = new Promise<void>((resolve) => {
              notifyNewContent = resolve;
            });

            const result = await Promise.race([
              streamComplete.then(() => 'complete' as const),
              nextContent.then(() => 'content' as const),
            ]);

            if (result === 'complete') {
              console.log('[useWebSocketRuntime] Stream completed');
              break;
            }
          }

          // Yield any remaining content
          if (accumulated.length > lastYielded) {
            const newContent = accumulated.slice(lastYielded);
            console.log('[useWebSocketRuntime] Final chunk:', newContent.length, 'chars');

            yield {
              content: [{ type: 'text' as const, text: newContent }],
              status: { type: 'running' },
            };
          }

          // Always yield final status to complete the message
          console.log('[useWebSocketRuntime] Yielding final status: complete');
          yield {
            status: { type: 'complete', reason: 'stop' },
          };
        } finally {
          // Ensure cleanup
          cleanup?.();
        }
      },
    }),
    []  // ← CRITICAL: Empty dependencies - create adapter ONCE
  );

  // Create assistant-ui LocalRuntime with our adapter
  const runtime = useLocalRuntime(adapter);

  // Expose utility functions
  const clearSession = useCallback(async () => {
    await wsRuntime.clearSession();
  }, [wsRuntime]);

  return {
    runtime,
    wsRuntime,
    clearSession,
  };
}
