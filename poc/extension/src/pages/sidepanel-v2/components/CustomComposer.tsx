/**
 * Custom Composer Component
 *
 * Integrates input history navigation (Arrow Up/Down) and command completion with assistant-ui's ComposerPrimitive
 */

import React, { useRef, useCallback } from 'react';
import {
  ComposerPrimitive,
  useComposerRuntime,
} from '@assistant-ui/react';
import { MousePointer2 } from 'lucide-react';
import { useCommandCompletionOrchestrator } from '../hooks/useCommandCompletionOrchestrator';
import { CommandCompletionDropdown } from './CommandCompletionDropdown';

export interface CustomComposerProps {
  sessionId: string | null;
  isClickModeActive: boolean;
  onToggleClickMode: () => void;
  onNavigateHistory: (direction: 'up' | 'down') => void;
  onMessageSent: (message: string) => void;
}

export function CustomComposer({
  sessionId,
  isClickModeActive,
  onToggleClickMode,
  onNavigateHistory,
  onMessageSent,
}: CustomComposerProps) {
  const composerRuntime = useComposerRuntime();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Command completion orchestrator - handles all autocomplete logic
  const commandCompletion = useCommandCompletionOrchestrator({
    sessionId,
    inputRef,
    composerRuntime,
  });

  // Handle form submission to track messages
  const handleSubmit = useCallback(() => {
    const state = composerRuntime.getState();
    if (state.text && state.text.trim()) {
      onMessageSent(state.text);
    }
  }, [composerRuntime, onMessageSent]);

  // Handle keyboard events with delegation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // 1. Command completion takes priority (returns true if handled)
      if (commandCompletion.handleKeyDown(e)) {
        return;
      }

      // 2. History navigation when autocomplete is hidden
      // Arrow Up - navigate to older messages
      if (e.key === 'ArrowUp' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        onNavigateHistory('up');

        // Move cursor to end after history navigation
        setTimeout(() => {
          if (inputRef.current) {
            const length = inputRef.current.value.length;
            inputRef.current.setSelectionRange(length, length);
          }
        }, 0);
      }

      // Arrow Down - navigate to newer messages
      if (e.key === 'ArrowDown' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        onNavigateHistory('down');

        // Move cursor to end after history navigation
        setTimeout(() => {
          if (inputRef.current) {
            const length = inputRef.current.value.length;
            inputRef.current.setSelectionRange(length, length);
          }
        }, 0);
      }
    },
    [commandCompletion, onNavigateHistory]
  );

  return (
    <>
      <div className="border-t border-border bg-card py-2 px-4">
        <ComposerPrimitive.Root className="flex items-end gap-2" onSubmit={handleSubmit}>
          <button
            onClick={onToggleClickMode}
            className={`btn-ghost flex items-center justify-center rounded-lg p-2.5 transition-colors shrink-0 ${
              isClickModeActive ? 'bg-primary text-primary-foreground' : ''
            }`}
            title={
              isClickModeActive
                ? 'Click mode active - click element on page'
                : 'Pick element from page'
            }
          >
            <MousePointer2 className="h-5 w-5" />
          </button>

          <ComposerPrimitive.Input
            ref={inputRef}
            autoFocus
            placeholder="Ask a question or describe what you'd like to do..."
            className="input-primary flex-1 rounded-lg px-4 py-2.5 text-sm resize-none"
            rows={1}
            onKeyDown={handleKeyDown}
          />

          <ComposerPrimitive.Send className="btn-primary rounded-lg px-5 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            Send
          </ComposerPrimitive.Send>
        </ComposerPrimitive.Root>
      </div>

      {/* Command Completion Dropdown */}
      <CommandCompletionDropdown
        isVisible={commandCompletion.isVisible}
        suggestions={commandCompletion.suggestions}
        selectedIndex={commandCompletion.selectedIndex}
        sessionId={sessionId}
        inputRef={inputRef}
        onSelect={commandCompletion.onCommandSelect}
        onClose={commandCompletion.onClose}
      />
    </>
  );
}
