/**
 * Hook for orchestrating command completion behavior
 *
 * Handles:
 * - Slash command detection with smart debouncing
 * - Keyboard navigation when autocomplete is visible
 * - Command insertion into composer
 */

import { useEffect, useRef, useCallback } from 'react';
import { useCommandCompletion } from './useCommandCompletion';

export interface UseCommandCompletionOrchestratorOptions {
  sessionId: string | null;
  inputRef: React.RefObject<HTMLTextAreaElement>;
  composerRuntime: any;
}

export interface UseCommandCompletionOrchestratorResult {
  suggestions: any[];
  isVisible: boolean;
  selectedIndex: number;
  handleKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => boolean;
  onCommandSelect: (index: number) => void;
  onClose: () => void;
}

export function useCommandCompletionOrchestrator({
  sessionId,
  inputRef,
  composerRuntime,
}: UseCommandCompletionOrchestratorOptions): UseCommandCompletionOrchestratorResult {
  const {
    suggestions,
    isVisible,
    selectedIndex,
    fetchSuggestions,
    selectSuggestion,
    moveSelection,
    hide,
  } = useCommandCompletion(sessionId);

  const currentPrefixRef = useRef<string>('');
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTextRef = useRef<string>('');

  // Detect slash commands and fetch suggestions
  useEffect(() => {
    const checkForSlashCommand = () => {
      if (!inputRef.current) return;

      try {
        const text = composerRuntime.getState().text;

        // Only process if text actually changed
        if (text === lastTextRef.current) return;
        lastTextRef.current = text;

        const cursorPos = inputRef.current.selectionStart || text.length;
        const textBeforeCursor = text.substring(0, cursorPos);

        // Match slash commands including colons and hyphens
        const slashMatch = textBeforeCursor.match(/\/([\w:\-]*)$/);

        if (slashMatch) {
          const prefix = '/' + slashMatch[1];

          // Only process if prefix changed
          if (prefix !== currentPrefixRef.current) {
            const wasEmpty = currentPrefixRef.current === '';
            currentPrefixRef.current = prefix;

            // Clear previous timer
            if (debounceTimerRef.current) {
              clearTimeout(debounceTimerRef.current);
            }

            // First slash or going from nothing to slash: fetch immediately
            if (wasEmpty || prefix === '/') {
              console.log('[COMMAND COMPLETION] Immediate fetch:', prefix);
              fetchSuggestions(prefix);
            } else {
              // Subsequent typing: debounce for 150ms
              debounceTimerRef.current = setTimeout(() => {
                console.log('[COMMAND COMPLETION] Debounced fetch:', prefix);
                fetchSuggestions(prefix);
              }, 150);
            }
          }
        } else {
          // Reset prefix and hide autocomplete immediately
          if (currentPrefixRef.current !== '') {
            currentPrefixRef.current = '';
            if (debounceTimerRef.current) {
              clearTimeout(debounceTimerRef.current);
            }
            if (isVisible) {
              hide();
            }
          }
        }
      } catch (error) {
        console.error('[COMMAND COMPLETION] Error checking slash command:', error);
      }
    };

    // Poll composer state every 100ms
    const interval = setInterval(checkForSlashCommand, 100);

    return () => {
      clearInterval(interval);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [composerRuntime, fetchSuggestions, hide, isVisible, inputRef]);

  // Insert selected command into composer
  const insertCommand = useCallback(
    (command: string) => {
      if (!inputRef.current) return;

      const text = composerRuntime.getState().text;
      const cursorPos = inputRef.current.selectionStart || text.length;
      const beforeCursor = text.substring(0, cursorPos);
      const afterCursor = text.substring(cursorPos);

      // Match slash command pattern
      const slashMatch = beforeCursor.match(/\/([\w:\-]*)$/);
      if (!slashMatch) return;

      const startPos = cursorPos - slashMatch[0].length;
      const newText = text.substring(0, startPos) + command + ' ' + afterCursor;

      composerRuntime.setText(newText);
      hide();

      // Set cursor after command + space
      setTimeout(() => {
        if (inputRef.current) {
          const newCursorPos = startPos + command.length + 1;
          inputRef.current.setSelectionRange(newCursorPos, newCursorPos);
          inputRef.current.focus();
        }
      }, 0);
    },
    [composerRuntime, hide, inputRef]
  );

  // Handle command selection
  const handleCommandSelect = useCallback(
    (index: number) => {
      const suggestion = selectSuggestion(index);
      if (suggestion) {
        insertCommand(suggestion.command);
      }
    },
    [selectSuggestion, insertCommand]
  );

  // Handle keyboard events when autocomplete is visible
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>): boolean => {
      if (!isVisible) return false;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          moveSelection(1);
          return true;
        case 'ArrowUp':
          e.preventDefault();
          moveSelection(-1);
          return true;
        case 'Enter':
          if (selectedIndex >= 0) {
            e.preventDefault();
            handleCommandSelect(selectedIndex);
          }
          return true;
        case 'Tab':
          e.preventDefault();
          if (selectedIndex >= 0) {
            handleCommandSelect(selectedIndex);
          } else if (suggestions.length > 0) {
            handleCommandSelect(0);
          }
          return true;
        case 'Escape':
          e.preventDefault();
          hide();
          return true;
      }

      return false;
    },
    [isVisible, selectedIndex, suggestions.length, moveSelection, handleCommandSelect, hide]
  );

  return {
    suggestions,
    isVisible,
    selectedIndex,
    handleKeyDown,
    onCommandSelect: handleCommandSelect,
    onClose: hide,
  };
}
