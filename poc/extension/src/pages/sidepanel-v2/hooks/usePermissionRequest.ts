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

export interface PermissionRequest {
  type: PermissionRequestType;
  requestId?: string;  // Optional for questions, required for tool/plan
  toolName?: string;
  inputData?: unknown;
  plan?: string;
  questions?: Array<{
    question: string;
    header: string;
    options: Array<{ label: string; description: string }>;
    multiSelect: boolean;
  }>;
  timeoutSeconds: number;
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
        setCurrentRequest({
          type: 'tool',
          requestId: message.request_id,
          toolName: message.tool_name,
          inputData: message.input_data,
          timeoutSeconds,
        });
      }

      startCountdown(timeoutSeconds, message.request_id);
    },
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

    startCountdown(timeoutSeconds);
  }, []);

  const startCountdown = useCallback((seconds: number, requestId: string) => {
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
          sendResponse(requestId, false, null);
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

      if (currentRequest) {
        sendResponse(currentRequest.requestId, true, answers || null);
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

    if (currentRequest) {
      sendResponse(currentRequest.requestId, false, null);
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

function sendResponse(requestId: string | undefined, approved: boolean, answers: Record<string, string> | null) {
  if (answers) {
    // User question response
    chrome.runtime.sendMessage({
      type: 'user_answers',
      answers,
    });
  } else {
    // Tool permission response
    if (!requestId) {
      console.error('[PermissionRequest] Missing request_id for permission response');
      return;
    }
    chrome.runtime.sendMessage({
      type: 'permission_response',
      request_id: requestId,
      approved,
    });
  }
}
