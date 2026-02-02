/**
 * Hook for managing input history with arrow key navigation
 *
 * Enhanced implementation with persistence:
 * - Arrow Up/Down to navigate through previous messages
 * - Automatic saving of sent messages to chrome.storage.local
 * - Per-tab history isolation
 * - Exposes entries for fuzzy search modal
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import type { InputHistoryEntry } from '../../../types';
import { InputHistoryRepository } from '../repositories/InputHistoryRepository';

const MAX_HISTORY = 50;

export interface UseInputHistoryResult {
  navigateHistory: (direction: 'up' | 'down', currentValue: string) => string;
  addToHistory: (message: string) => void;
  clearHistory: () => void;
  entries: InputHistoryEntry[];
}

export function useInputHistory(tabId: number | null): UseInputHistoryResult {
  const [entries, setEntries] = useState<InputHistoryEntry[]>([]);
  const [position, setPosition] = useState<number>(-1);
  const [draft, setDraft] = useState<string>('');

  // Create repository instance (stable across renders)
  const repository = useMemo(() => new InputHistoryRepository(MAX_HISTORY), []);

  // Load history from storage when tab changes
  useEffect(() => {
    if (!tabId) {
      console.log('[INPUT HISTORY] No tab ID, clearing history');
      setEntries([]);
      setPosition(-1);
      setDraft('');
      return;
    }

    console.log('[INPUT HISTORY] Loading history for tab:', tabId);

    repository
      .load(tabId)
      .then((loadedEntries) => {
        setEntries(loadedEntries);
        setPosition(-1);
        setDraft('');
        console.log('[INPUT HISTORY] Loaded', loadedEntries.length, 'entries for tab', tabId);
      })
      .catch((error) => {
        console.error('[INPUT HISTORY] Failed to load history:', error);
        setEntries([]);
      });
  }, [tabId, repository]);

  const addToHistory = useCallback(
    (message: string) => {
      if (!message || message.trim() === '') return;
      if (!tabId) {
        console.warn('[INPUT HISTORY] No tab ID, skipping save');
        return;
      }

      // Update local state immediately
      setEntries((prev) => {
        // Avoid duplicates of the last message
        const newEntries =
          prev.length > 0 && prev[0].message === message
            ? prev
            : [{ message, timestamp: Date.now() }, ...prev].slice(0, MAX_HISTORY);
        return newEntries;
      });

      // Reset navigation
      setPosition(-1);
      setDraft('');

      // Save to storage (async, don't block)
      repository.addEntry(tabId, message).catch((error) => {
        console.error('[INPUT HISTORY] Failed to save entry:', error);
      });
    },
    [tabId, repository]
  );

  const navigateHistory = useCallback(
    (direction: 'up' | 'down', currentValue: string): string => {
      if (entries.length === 0) return currentValue;

      let newPosition: number;

      if (direction === 'up') {
        // Save draft when starting navigation
        if (position === -1) {
          setDraft(currentValue);
          newPosition = 0;
        } else {
          newPosition = Math.min(position + 1, entries.length - 1);
        }

        setPosition(newPosition);
        return entries[newPosition].message;
      } else {
        // down
        if (position <= 0) {
          setPosition(-1);
          return draft; // Return to draft
        }

        newPosition = position - 1;
        setPosition(newPosition);
        return entries[newPosition].message;
      }
    },
    [entries, position, draft]
  );

  const clearHistory = useCallback(() => {
    setEntries([]);
    setPosition(-1);
    setDraft('');

    if (tabId) {
      repository.delete(tabId).catch((error) => {
        console.error('[INPUT HISTORY] Failed to clear history:', error);
      });
    }
  }, [tabId, repository]);

  return {
    navigateHistory,
    addToHistory,
    clearHistory,
    entries,
  };
}
