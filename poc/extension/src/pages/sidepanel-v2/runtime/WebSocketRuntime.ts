/**
 * WebSocket Runtime Adapter for assistant-ui
 *
 * Bridges assistant-ui's LocalRuntime with our Chrome extension WebSocket backend.
 * Handles message passing between React components and background.ts service worker.
 */

import type {
  BackgroundToSidepanelMessage,
  SendChatRuntimeMessage,
  ServerMessage,
  ResponseChunkMessage,
  ThinkingMessage,
  ToolActivityMessage,
  CapturedElement,
} from '../../../types';

export interface WebSocketRuntimeConfig {
  onThinking?: (content: string, done: boolean) => void;
  onToolActivity?: (activity: ToolActivityMessage) => void;
  onError?: (error: string) => void;
}

export class WebSocketRuntime {
  private listeners: Set<(message: BackgroundToSidepanelMessage) => void> = new Set();
  private config: WebSocketRuntimeConfig;
  private currentMessageId: string | null = null;

  constructor(config: WebSocketRuntimeConfig = {}) {
    console.log('[WebSocketRuntime] Constructor called');
    this.config = config;
    this.setupMessageListener();
  }

  /**
   * Set up listener for messages from background.ts
   */
  private setupMessageListener(): void {
    console.log('[WebSocketRuntime] Setting up message listener');

    chrome.runtime.onMessage.addListener((message: BackgroundToSidepanelMessage) => {
      console.log('[WebSocketRuntime] Received chrome.runtime message:', message);

      // Notify all registered listeners
      this.listeners.forEach(listener => {
        console.log('[WebSocketRuntime] Notifying listener');
        listener(message);
      });

      // Handle specific message types for callbacks
      if (message.type === 'server_message') {
        console.log('[WebSocketRuntime] Server message:', message.message.type);
        this.handleServerMessage(message.message);
      }
    });

    console.log('[WebSocketRuntime] Message listener set up complete');
  }

  /**
   * Handle server messages and trigger appropriate callbacks
   */
  private handleServerMessage(message: ServerMessage): void {
    switch (message.type) {
      case 'thinking':
        this.config.onThinking?.(message.content, message.done);
        break;

      case 'tool_activity':
        this.config.onToolActivity?.(message);
        break;

      case 'error':
        this.config.onError?.(message.message);
        break;

      default:
        // Other message types handled by listeners
        break;
    }
  }

  /**
   * Send a chat message to the backend
   *
   * @param message - The user's message text
   * @param selectedText - Optional selected text from page
   * @param elementContext - Optional captured element context
   * @returns Promise that resolves when message is sent
   */
  async sendMessage(
    message: string,
    selectedText?: string | null,
    elementContext?: CapturedElement | null
  ): Promise<void> {
    // Generate message ID for tracking
    this.currentMessageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const runtimeMessage: SendChatRuntimeMessage = {
      type: 'send_chat',
      message,
      selectedText,
      elementContext,
    };

    // Send to background.ts via Chrome runtime messaging
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(runtimeMessage, (response) => {
        if (chrome.runtime.lastError) {
          const errorMsg = chrome.runtime.lastError.message;
          console.error('[WebSocketRuntime] Failed to send message:', errorMsg);
          reject(new Error(`Failed to send message: ${errorMsg}`));
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Create an async generator for streaming responses
   *
   * This is used by assistant-ui to handle streaming message chunks
   */
  async *streamResponse(): AsyncGenerator<string, void, unknown> {
    let accumulated = '';
    let isDone = false;

    // Create promise that resolves when stream is complete
    const streamComplete = new Promise<void>((resolve) => {
      const listener = (message: BackgroundToSidepanelMessage) => {
        if (message.type === 'server_message') {
          const serverMsg = message.message;

          if (serverMsg.type === 'response_chunk') {
            const chunk = serverMsg as ResponseChunkMessage;

            // Accumulate content
            accumulated += chunk.content;

            // Check if done
            if (chunk.done) {
              isDone = true;
              this.listeners.delete(listener);
              resolve();
            }
          }
        }
      };

      this.listeners.add(listener);
    });

    // Yield chunks as they arrive
    let lastYielded = 0;

    while (!isDone) {
      if (accumulated.length > lastYielded) {
        yield accumulated.substring(lastYielded);
        lastYielded = accumulated.length;
      }

      // Small delay to avoid tight loop
      await new Promise(r => setTimeout(r, 10));
    }

    // Yield any remaining content
    if (accumulated.length > lastYielded) {
      yield accumulated.substring(lastYielded);
    }

    // Wait for stream to complete
    await streamComplete;
  }

  /**
   * Register a listener for all background messages
   */
  addListener(listener: (message: BackgroundToSidepanelMessage) => void): () => void {
    console.log('[WebSocketRuntime] addListener called, current size:', this.listeners.size);
    this.listeners.add(listener);
    console.log('[WebSocketRuntime] Listener added, new size:', this.listeners.size);

    // Return cleanup function
    return () => {
      console.log('[WebSocketRuntime] Removing listener');
      this.listeners.delete(listener);
    };
  }

  /**
   * Cancel the current request
   */
  async cancelRequest(): Promise<void> {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type: 'cancel_request' }, (response) => {
        if (chrome.runtime.lastError) {
          console.warn('[WebSocketRuntime] Cancel request failed:', chrome.runtime.lastError.message);
          // Resolve anyway - it's okay if cancel fails
          resolve();
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Clear the current session
   */
  async clearSession(): Promise<void> {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type: 'clear_session' }, (response) => {
        if (chrome.runtime.lastError) {
          console.warn('[WebSocketRuntime] Clear session failed:', chrome.runtime.lastError.message);
          // Resolve anyway - it's okay if clear fails
          resolve();
        } else {
          resolve();
        }
      });
    });
  }
}
