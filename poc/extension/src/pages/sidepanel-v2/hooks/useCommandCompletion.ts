/**
 * Hook for managing command completion with slash commands
 *
 * Provides autocomplete suggestions for slash commands:
 * - Detects "/" prefix in input
 * - Fetches matching commands from API
 * - Supports keyboard navigation (arrows, tab, enter, escape)
 * - Session-aware (shows waiting message when no session)
 */

import { useState, useCallback, useRef } from 'react';
import type { CommandSuggestion } from '../../../types';

export interface UseCommandCompletionResult {
  suggestions: CommandSuggestion[];
  isVisible: boolean;
  isLoading: boolean;
  selectedIndex: number;
  fetchSuggestions: (prefix: string) => Promise<void>;
  selectSuggestion: (index: number) => CommandSuggestion | null;
  moveSelection: (delta: number) => void;
  hide: () => void;
}

export function useCommandCompletion(
  sessionId: string | null
): UseCommandCompletionResult {
  const [suggestions, setSuggestions] = useState<CommandSuggestion[]>([]);
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchSuggestions = useCallback(
    async (prefix: string) => {
      // Cancel previous request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // If no session, show waiting message
      if (!sessionId) {
        setSuggestions([]);
        setIsVisible(true);
        setIsLoading(false);
        setSelectedIndex(-1);
        return;
      }

      abortControllerRef.current = new AbortController();
      setIsLoading(true);

      try {
        const url = `http://localhost:3456/api/v1/projects/${sessionId}/commands?mode=agent&prefix=${encodeURIComponent(prefix)}&limit=20`;
        const response = await fetch(url, {
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        setSuggestions(data.commands || []);
        setIsVisible(true);
        setSelectedIndex(-1);
      } catch (error: any) {
        if (error.name === 'AbortError') return;
        console.error('[COMMAND COMPLETION] Failed to fetch:', error);
        hide();
      } finally {
        setIsLoading(false);
      }
    },
    [sessionId]
  );

  const selectSuggestion = useCallback(
    (index: number): CommandSuggestion | null => {
      if (index < 0 || index >= suggestions.length) return null;
      return suggestions[index];
    },
    [suggestions]
  );

  const moveSelection = useCallback(
    (delta: number) => {
      if (suggestions.length === 0) return;

      setSelectedIndex((prev) => {
        let newIndex = prev + delta;

        // Circular navigation - wrap around at boundaries
        if (newIndex < 0) {
          newIndex = suggestions.length - 1;
        } else if (newIndex >= suggestions.length) {
          newIndex = 0;
        }

        console.log('[COMMAND COMPLETION] moveSelection:', { prev, delta, newIndex, total: suggestions.length });
        return newIndex;
      });
    },
    [suggestions.length]
  );

  const hide = useCallback(() => {
    setIsVisible(false);
    setSuggestions([]);
    setSelectedIndex(-1);
    setIsLoading(false);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  return {
    suggestions,
    isVisible,
    isLoading,
    selectedIndex,
    fetchSuggestions,
    selectSuggestion,
    moveSelection,
    hide,
  };
}
