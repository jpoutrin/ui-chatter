/**
 * Hook for handling permission requests from the server
 *
 * Handles:
 * - Listening for permission_request and ask_user_question messages
 * - Managing permission request state
 * - Countdown timer for auto-deny
 * - Sending permission responses back to server
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type {
  BackgroundToSidepanelMessage,
  PermissionRequestMessage,
  AskUserQuestionMessage,
} from '../../../types';

export type PermissionRequestType = 'tool' | 'plan' | 'question';

// Discriminated union for type safety
export type PermissionRequest =
  | ToolPermissionRequest
  | PlanPermissionRequest
  | QuestionRequest;

interface ToolPermissionRequest {
  type: 'tool';
  requestId: string;  // Required for tools
  toolName: string;
  inputData?: unknown;
  timeoutSeconds: number;
}

interface PlanPermissionRequest {
  type: 'plan';
  requestId: string;  // Required for plans
  toolName: 'ExitPlanMode';
  plan: string;
  timeoutSeconds: number;
}

interface QuestionRequest {
  type: 'question';
  questions: Array<{
    question: string;
    header: string;
    options: Array<{ label: string; description: string }>;
    multiSelect: boolean;
  }>;
  timeoutSeconds: number;
  // No requestId - enforced by type system
}

export interface UsePermissionRequestResult {
  currentRequest: PermissionRequest | null;
  countdown: number;
  approve: (answers?: Record<string, string>) => void;
  deny: () => void;
}

export function usePermissionRequest(): UsePermissionRequestResult {
  const [currentRequest, setCurrentRequest] = useState<PermissionRequest | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Clear timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Listen for permission request messages
  useEffect(() => {
    const handleMessage = (message: BackgroundToSidepanelMessage) => {
      if (message.type === 'server_message') {
        const serverMsg = message.message;

        if (serverMsg.type === 'permission_request') {
          handlePermissionRequest(serverMsg);
        } else if (serverMsg.type === 'ask_user_question') {
          handleAskUserQuestion(serverMsg);
        }
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);

    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  const handlePermissionRequest = useCallback(
    (message: PermissionRequestMessage) => {
      console.log('[PermissionRequest] Received:', message);

      // Validate required fields
      if (!message.request_id || message.request_id.trim() === '') {
        console.error('[PermissionRequest] Invalid request: missing or empty request_id');
        return;
      }

      const inputData = message.input_data as any;
      const requestType = inputData?.request_type;
      const timeoutSeconds = message.timeout_seconds || 60;

      if (requestType === 'plan_approval') {
        // Plan approval request
        setCurrentRequest({
          type: 'plan',
          requestId: message.request_id,
          toolName: 'ExitPlanMode',
          plan: inputData?.plan || '',
          timeoutSeconds,
        });
      } else {
        // Regular tool permission request
        if (!message.tool_name || message.tool_name.trim() === '') {
          console.error('[PermissionRequest] Invalid request: missing or empty tool_name');
          return;
        }

        setCurrentRequest({
          type: 'tool',
          requestId: message.request_id,
          toolName: message.tool_name,
          inputData: message.input_data,
          timeoutSeconds,
        });
      }

      // Pass timeout handler that sends permission denial
      startCountdown(timeoutSeconds, () => {
        sendPermissionResponse(message.request_id, false);
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleAskUserQuestion = useCallback((message: AskUserQuestionMessage) => {
    console.log('[AskUserQuestion] Received:', message);

    const timeoutSeconds = message.timeout_seconds || 60;

    setCurrentRequest({
      type: 'question',
      questions: message.questions,
      timeoutSeconds,
    });

    // Pass timeout handler that sends empty answers
    startCountdown(timeoutSeconds, () => {
      sendQuestionResponse({});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startCountdown = useCallback((seconds: number, onTimeout: () => void) => {
    setCountdown(seconds);

    // Clear any existing timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    // Start new countdown
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          // Auto-deny when countdown reaches 0
          if (timerRef.current) {
            clearInterval(timerRef.current);
          }
          onTimeout();  // Execute type-specific timeout handler
          setCurrentRequest(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const approve = useCallback(
    (answers?: Record<string, string>) => {
      console.log('[PermissionRequest] Approved', answers);

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      if (!currentRequest) return;

      // Type-safe response handling
      if (currentRequest.type === 'question') {
        // Questions send answers
        sendQuestionResponse(answers || {});
      } else {
        // Tools and plans send permission approval
        sendPermissionResponse(currentRequest.requestId, true);
      }

      setCurrentRequest(null);
      setCountdown(0);
    },
    [currentRequest]
  );

  const deny = useCallback(() => {
    console.log('[PermissionRequest] Denied');

    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    if (!currentRequest) return;

    // Type-safe response handling
    if (currentRequest.type === 'question') {
      // Deny questions = send empty answers
      sendQuestionResponse({});
    } else {
      // Deny permissions = send permission denial
      sendPermissionResponse(currentRequest.requestId, false);
    }

    setCurrentRequest(null);
    setCountdown(0);
  }, [currentRequest]);

  return {
    currentRequest,
    countdown,
    approve,
    deny,
  };
}

// Specialized response functions for type safety
function sendPermissionResponse(requestId: string, approved: boolean): void {
  chrome.runtime.sendMessage({
    type: 'permission_response',
    request_id: requestId,
    approved,
  });
}

function sendQuestionResponse(answers: Record<string, string>): void {
  chrome.runtime.sendMessage({
    type: 'user_answers',
    answers,
  });
}
