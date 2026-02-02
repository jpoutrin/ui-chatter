/**
 * Hook for managing input history with arrow key navigation
 *
 * Simple implementation for Phase 2:
 * - Arrow Up/Down to navigate through previous messages
 * - Automatic saving of sent messages
 * - Per-session history (future: per-tab)
 */

import { useState, useCallback, useEffect } from 'react';

const MAX_HISTORY = 50;

export interface UseInputHistoryResult {
  navigateHistory: (direction: 'up' | 'down', currentValue: string) => string;
  addToHistory: (message: string) => void;
  clearHistory: () => void;
}

export function useInputHistory(): UseInputHistoryResult {
  const [history, setHistory] = useState<string[]>([]);
  const [position, setPosition] = useState<number>(-1);
  const [draft, setDraft] = useState<string>('');

  const addToHistory = useCallback((message: string) => {
    if (!message || message.trim() === '') return;

    setHistory((prev) => {
      // Avoid duplicates of the last message
      const newHistory = prev[0] === message ? prev : [message, ...prev];
      return newHistory.slice(0, MAX_HISTORY);
    });

    // Reset navigation
    setPosition(-1);
    setDraft('');
  }, []);

  const navigateHistory = useCallback(
    (direction: 'up' | 'down', currentValue: string): string => {
      if (history.length === 0) return currentValue;

      let newPosition: number;

      if (direction === 'up') {
        // Save draft when starting navigation
        if (position === -1) {
          setDraft(currentValue);
          newPosition = 0;
        } else {
          newPosition = Math.min(position + 1, history.length - 1);
        }

        setPosition(newPosition);
        return history[newPosition];
      } else {
        // down
        if (position <= 0) {
          setPosition(-1);
          return draft; // Return to draft
        }

        newPosition = position - 1;
        setPosition(newPosition);
        return history[newPosition];
      }
    },
    [history, position, draft]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    setPosition(-1);
    setDraft('');
  }, []);

  return {
    navigateHistory,
    addToHistory,
    clearHistory,
  };
}
