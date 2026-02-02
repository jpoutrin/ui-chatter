/**
 * Chat Interface Component
 *
 * Main chat UI using assistant-ui's Thread and Composer components
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  AssistantRuntimeProvider,
  ThreadPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
} from '@assistant-ui/react';
import { useWebSocketRuntime } from '../hooks/useWebSocketRuntime';
import { useTabConnection } from '../hooks/useTabConnection';
import { useElementSelection } from '../hooks/useElementSelection';
import { usePermissionMode } from '../hooks/usePermissionMode';
import { usePermissionRequest } from '../hooks/usePermissionRequest';
import { useToolActivity } from '../hooks/useToolActivity';
import { MarkdownContent } from './MarkdownContent';
import { SessionDropdown } from './SessionDropdown';
import { ElementDisplay } from './ElementDisplay';
import { PermissionModal } from './PermissionModal';
import { PermissionModeSelector } from './PermissionModeSelector';
import { ToolActivityPanel } from './ToolActivityPanel';
import { MousePointer2 } from 'lucide-react';
import '../styles/theme.css';

export function ChatInterface() {
  const [currentSessionId, setCurrentSessionId] = useState<string | undefined>();

  // Initialize tab connection
  const { sessionId: tabSessionId, isConnected } = useTabConnection();

  const { elementContext, isClickModeActive, toggleClickMode, clearElement } =
    useElementSelection();

  const { mode, setMode, handlePlanApproval, cycleMode } = usePermissionMode();
  const { currentRequest, countdown, approve, deny } = usePermissionRequest();
  const { tools, clearCompleted, clearFailed, dismissTool } = useToolActivity();

  // Memoize elementContext to prevent runtime recreation
  // Only recreate when the actual content changes, not the object reference
  const memoizedElementContext = useMemo(() => elementContext, [
    elementContext?.element?.cssSelector,
    elementContext?.element?.textContent,
    elementContext?.page?.url,
  ]);

  // Memoize callbacks to prevent WebSocketRuntime from being recreated on every render
  const onThinking = useCallback((content: string, done: boolean) => {
    console.log('[THINKING]', done ? 'Done' : 'In progress:', content);
  }, []);

  const onToolActivity = useCallback((activity: any) => {
    console.log('[TOOL]', activity.tool_name, activity.status);
  }, []);

  const onError = useCallback((error: string) => {
    console.error('[ERROR]', error);
  }, []);

  const { runtime, clearSession } = useWebSocketRuntime({
    elementContext: memoizedElementContext,
    onThinking,
    onToolActivity,
    onError,
  });

  // Handle plan approval auto-switch
  const handleApprove = (answers?: Record<string, string>) => {
    approve(answers);
    // Trigger plan approval mode switch for plan type or ExitPlanMode tool
    if (
      currentRequest?.type === 'plan' ||
      (currentRequest?.type === 'tool' && currentRequest.toolName === 'ExitPlanMode')
    ) {
      handlePlanApproval();
    }
  };

  // Keyboard shortcut for cycling permission modes (Shift+Tab)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.shiftKey && event.key === 'Tab') {
        event.preventDefault();
        event.stopPropagation();
        cycleMode();
      }
    };

    // Use capture phase to intercept before browser's default handling
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [cycleMode]);

  const handleSessionSelect = async (sessionId: string) => {
    console.log('[SessionManagement] Switching to session:', sessionId);
    setCurrentSessionId(sessionId);

    // Request session switch from background
    chrome.runtime.sendMessage(
      { type: 'switch_session', sessionId },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('[SessionManagement] Failed to switch session:', chrome.runtime.lastError);
        } else {
          console.log('[SessionManagement] Session switched successfully');
        }
      }
    );
  };

  const handleNewSession = async () => {
    console.log('[SessionManagement] Creating new session');
    await clearSession();
    setCurrentSessionId(undefined);
  };

  const handleDeleteSession = async (sessionId: string) => {
    console.log('[SessionManagement] Deleting session:', sessionId);

    chrome.runtime.sendMessage(
      { type: 'delete_session', sessionId },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('[SessionManagement] Failed to delete session:', chrome.runtime.lastError);
        } else {
          console.log('[SessionManagement] Session deleted successfully');
        }
      }
    );
  };

  // Guard against undefined runtime
  if (!runtime) {
    return (
      <div className="flex h-full items-center justify-center bg-extension-bg">
        <div className="text-extension-text-secondary">Loading...</div>
      </div>
    );
  }

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <div className="flex h-full flex-col bg-background text-foreground">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-card-foreground">
                UI Chatter
              </h1>
              <div
                className={`h-2 w-2 rounded-full ${
                  isConnected ? 'bg-success' : 'bg-destructive'
                }`}
                title={isConnected ? 'Connected' : 'Disconnected'}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {isConnected ? 'Connected to backend' : 'Waiting for connection...'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <SessionDropdown
              currentSessionId={currentSessionId}
              onSessionSelect={handleSessionSelect}
              onNewSession={handleNewSession}
              onDeleteSession={handleDeleteSession}
            />

            <button
              onClick={clearSession}
              className="btn-ghost rounded-lg px-3 py-1.5 text-sm transition-colors"
            >
              Clear Session
            </button>
          </div>
        </header>

        {/* Element Display */}
        <ElementDisplay element={elementContext} onClear={clearElement} />

        {/* Tool Activity Panel */}
        <ToolActivityPanel
          tools={tools}
          onClearCompleted={clearCompleted}
          onClearFailed={clearFailed}
          onDismissTool={dismissTool}
        />

        {/* Chat Thread */}
        <div className="flex-1 overflow-hidden">
          <ThreadPrimitive.Root className="h-full flex flex-col">
            <ThreadPrimitive.Viewport className="flex-1 overflow-y-auto px-4 py-2">
              <ThreadPrimitive.Messages
                components={{
                  UserMessage: UserMessageComponent,
                  AssistantMessage: AssistantMessageComponent,
                }}
              />
            </ThreadPrimitive.Viewport>

            {/* Composer (Input) */}
            <div className="border-t border-border bg-card py-2 px-4">
              <ComposerPrimitive.Root className="flex items-end gap-2">
                <button
                  onClick={toggleClickMode}
                  className={`btn-ghost flex items-center justify-center rounded-lg p-2.5 transition-colors shrink-0 ${
                    isClickModeActive ? 'bg-primary text-primary-foreground' : ''
                  }`}
                  title={isClickModeActive ? 'Click mode active - click element on page' : 'Pick element from page'}
                >
                  <MousePointer2 className="h-5 w-5" />
                </button>
                <ComposerPrimitive.Input
                  autoFocus
                  placeholder="Ask a question or describe what you'd like to do..."
                  className="input-primary flex-1 rounded-lg px-4 py-2.5 text-sm resize-none"
                  rows={1}
                />
                <ComposerPrimitive.Send className="btn-primary rounded-lg px-5 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  Send
                </ComposerPrimitive.Send>
              </ComposerPrimitive.Root>
            </div>

            {/* Permission Mode Selector */}
            <div className="border-t border-border bg-secondary/50 px-4 py-2 flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">Mode:</span>
              <PermissionModeSelector
                currentMode={mode}
                onModeChange={(newMode) => setMode(newMode, true)}
              />
              <span className="text-xs text-muted-foreground ml-auto">Press Shift+Tab to cycle</span>
            </div>
          </ThreadPrimitive.Root>
        </div>
      </div>

      {/* Permission Modal */}
      <PermissionModal
        request={currentRequest}
        countdown={countdown}
        onApprove={handleApprove}
        onDeny={deny}
      />
    </AssistantRuntimeProvider>
  );
}

/**
 * User Message Component
 */
function UserMessageComponent() {
  const [content, setContent] = React.useState('');

  return (
    <MessagePrimitive.Root className="mb-4">
      <div className="flex justify-end">
        <div className="message-user max-w-[75%] rounded-2xl px-4 py-2.5 shadow-sm">
          <MessagePrimitive.Content
            className="text-sm break-words"
            components={{
              Text: ({ text, type, status }) => {
                React.useEffect(() => {
                  if (text) {
                    setContent(text);
                  }
                }, [text, type, status]);
                return <div className="whitespace-pre-wrap">{text || ''}</div>;
              },
            }}
          />
        </div>
      </div>
    </MessagePrimitive.Root>
  );
}

/**
 * Assistant Message Component
 */
function AssistantMessageComponent() {
  const [content, setContent] = React.useState('');

  return (
    <MessagePrimitive.Root className="mb-4">
      <div className="flex justify-start">
        <div className="message-assistant max-w-[85%] rounded-2xl px-4 py-3 shadow-sm">
          <MessagePrimitive.Content
            components={{
              Text: ({ text, type, status }) => {
                React.useEffect(() => {
                  console.log('[AssistantMessage] Received text:', text);
                  console.log('[AssistantMessage] Type:', type, 'Status:', status);
                  if (text) {
                    console.log('[AssistantMessage] Setting content:', text.substring(0, 50));
                    setContent(text);
                  }
                }, [text, type, status]);

                const isGenerating = status?.type === 'running';

                return (
                  <div className="text-sm">
                    <MarkdownContent content={text || ''} />
                    {isGenerating && (
                      <span className="inline-flex items-center ml-1 text-muted-foreground text-xs italic">
                        <span className="animate-pulse">Thinking...</span>
                      </span>
                    )}
                  </div>
                );
              },
            }}
          />

          {/* Action buttons */}
          <div className="mt-3 flex gap-3 pt-2 border-t border-border">
            <button
              onClick={() => {
                navigator.clipboard.writeText(content);
                console.log('Copied to clipboard');
              }}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              title="Copy message"
            >
              Copy
            </button>
          </div>
        </div>
      </div>
    </MessagePrimitive.Root>
  );
}
