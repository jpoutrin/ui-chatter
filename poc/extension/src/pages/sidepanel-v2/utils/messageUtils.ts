/**
 * Message Utilities
 *
 * Centralized logic for transforming and filtering messages
 * Extracted from V1 implementation (sidepanel.ts lines 342-354)
 */

import type { BackendMessage } from '../../../types';

/**
 * Extract text content from backend message format
 * Handles both string and array formats
 *
 * @param content - Message content (string or array of text blocks)
 * @returns Extracted text content
 */
export function extractMessageText(
  content: string | Array<{type: string, text: string}>
): string {
  if (typeof content === 'string') {
    return content;
  }

  if (Array.isArray(content)) {
    // Claude API format: [{type: "text", text: "..."}, ...]
    return content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('\n');
  }

  return String(content);
}

/**
 * Transform backend message to assistant-ui ThreadMessage format
 *
 * @param message - Backend message from API
 * @returns ThreadMessage compatible with assistant-ui
 */
export function transformToThreadMessage(message: BackendMessage) {
  const textContent = extractMessageText(message.content);

  return {
    id: message.uuid || `msg_${Date.now()}_${Math.random()}`,
    role: message.role === 'user' ? 'user' : 'assistant',
    content: [
      {
        type: 'text' as const,
        text: textContent,
      },
    ],
    createdAt: message.timestamp ? new Date(message.timestamp) : new Date(),
  };
}

/**
 * Filter messages to exclude empty and tool-only messages
 *
 * @param messages - Array of backend messages
 * @returns Filtered array with valid messages only
 */
export function filterValidMessages(messages: BackendMessage[]): BackendMessage[] {
  return messages.filter(msg => {
    const textContent = extractMessageText(msg.content);

    // Skip empty messages (tool results, empty user messages)
    if (!textContent || textContent.trim() === '') {
      console.log('[MESSAGE UTILS] Skipping empty message:', msg.role, msg.uuid);
      return false;
    }

    return true;
  });
}

/**
 * Transform and filter backend messages to assistant-ui format
 *
 * @param messages - Raw backend messages
 * @returns Array of message objects ready for assistant-ui
 */
export function prepareMessagesForThread(messages: BackendMessage[]) {
  const validMessages = filterValidMessages(messages);
  return validMessages.map(transformToThreadMessage);
}
