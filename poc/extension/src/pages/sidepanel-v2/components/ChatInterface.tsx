/**
 * Chat Interface Component
 *
 * Main chat UI using assistant-ui's Thread and Composer components
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  AssistantRuntimeProvider,
  ThreadPrimitive,
  MessagePrimitive,
  useComposerRuntime,
} from '@assistant-ui/react';
import { useWebSocketRuntime } from '../hooks/useWebSocketRuntime';
import { useTabConnection } from '../hooks/useTabConnection';
import { useElementSelection } from '../hooks/useElementSelection';
import { usePermissionMode } from '../hooks/usePermissionMode';
import { usePermissionRequest } from '../hooks/usePermissionRequest';
import { useToolActivity } from '../hooks/useToolActivity';
import { useChatHistory } from '../hooks/useChatHistory';
import { useInputHistory } from '../hooks/useInputHistory';
import { MarkdownContent } from './MarkdownContent';
import { SessionDropdown } from './SessionDropdown';
import { ElementDisplay } from './ElementDisplay';
import { PermissionModal } from './PermissionModal';
import { PermissionModeSelector } from './PermissionModeSelector';
import { ToolActivityPanel } from './ToolActivityPanel';
import { InputHistoryModal } from './InputHistoryModal';
import { CustomComposer } from './CustomComposer';
import '../styles/theme.css';

export function ChatInterface() {
  const [currentSessionId, setCurrentSessionId] = useState<string | undefined>();
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  // Initialize tab connection
  const { tabId, sessionId: tabSessionId, isConnected } = useTabConnection();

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

  // Chat history loading
  const { loadHistory, isLoading: isLoadingHistory, error: historyError } = useChatHistory(runtime);

  // Input history with persistence
  const { navigateHistory, addToHistory, entries: historyEntries } = useInputHistory(tabId);

  // Handle history navigation - needs to be called from within composer context
  const handleHistoryNavigation = useCallback((direction: 'up' | 'down', composerRuntime: any) => {
    const currentState = composerRuntime.getState();
    const newValue = navigateHistory(direction, currentState.text);
    composerRuntime.setText(newValue);
  }, [navigateHistory]);

  // Handle message sent - add to input history
  const handleMessageSent = useCallback((message: string) => {
    addToHistory(message);
  }, [addToHistory]);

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

  // Load chat history when tab session changes
  useEffect(() => {
    if (tabSessionId && tabSessionId !== currentSessionId) {
      console.log('[ChatInterface] Tab session changed, loading history:', tabSessionId);
      loadHistory(tabSessionId);
      setCurrentSessionId(tabSessionId);
    }
  }, [tabSessionId, currentSessionId, loadHistory]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Shift+Tab: cycle permission modes
      if (event.shiftKey && event.key === 'Tab') {
        event.preventDefault();
        event.stopPropagation();
        cycleMode();
        return;
      }

      // Ctrl+R or Command+R (Mac): open input history fuzzy search
      if ((event.ctrlKey || event.metaKey) && event.key === 'r') {
        event.preventDefault();
        event.stopPropagation();
        setHistoryModalOpen(true);
        return;
      }
    };

    // Use capture phase to intercept before browser's default handling
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [cycleMode]);

  const handleSessionSelect = async (sessionId: string) => {
    console.log('[SessionManagement] Switching to session:', sessionId);
    setCurrentSessionId(sessionId);

    // Load history for the new session
    await loadHistory(sessionId);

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
              {isLoadingHistory && (
                <span className="text-xs text-muted-foreground italic">Loading history...</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {historyError ? (
                <span className="text-destructive">Error: {historyError}</span>
              ) : isConnected ? (
                'Connected to backend'
              ) : (
                'Waiting for connection...'
              )}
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
            <ComposerWrapper
              sessionId={tabSessionId}
              isClickModeActive={isClickModeActive}
              toggleClickMode={toggleClickMode}
              onNavigateHistory={handleHistoryNavigation}
              onMessageSent={handleMessageSent}
            />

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

      {/* Input History Modal - Rendered inside provider to access runtime */}
      <InputHistoryModalWrapper
        isOpen={historyModalOpen}
        entries={historyEntries}
        onClose={() => setHistoryModalOpen(false)}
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

/**
 * Composer Wrapper Component
 *
 * Wrapper to access useComposerRuntime() hook which requires being inside ThreadPrimitive.Root
 */
interface ComposerWrapperProps {
  sessionId: string | null;
  isClickModeActive: boolean;
  toggleClickMode: () => void;
  onNavigateHistory: (direction: 'up' | 'down', composerRuntime: any) => void;
  onMessageSent: (message: string) => void;
}

function ComposerWrapper({
  sessionId,
  isClickModeActive,
  toggleClickMode,
  onNavigateHistory,
  onMessageSent,
}: ComposerWrapperProps) {
  const composerRuntime = useComposerRuntime();

  const handleNavigation = React.useCallback(
    (direction: 'up' | 'down') => {
      onNavigateHistory(direction, composerRuntime);
    },
    [composerRuntime, onNavigateHistory]
  );

  return (
    <CustomComposer
      sessionId={sessionId}
      isClickModeActive={isClickModeActive}
      onToggleClickMode={toggleClickMode}
      onNavigateHistory={handleNavigation}
      onMessageSent={onMessageSent}
    />
  );
}

/**
 * Input History Modal Wrapper
 *
 * Wrapper to access useComposerRuntime() for setting selected history text
 */
interface InputHistoryModalWrapperProps {
  isOpen: boolean;
  entries: any[];
  onClose: () => void;
}

function InputHistoryModalWrapper({
  isOpen,
  entries,
  onClose,
}: InputHistoryModalWrapperProps) {
  const composerRuntime = useComposerRuntime();

  const handleSelect = React.useCallback(
    (message: string) => {
      composerRuntime.setText(message);
      onClose();
    },
    [composerRuntime, onClose]
  );

  return (
    <InputHistoryModal
      isOpen={isOpen}
      entries={entries}
      onClose={onClose}
      onSelect={handleSelect}
    />
  );
}
