/**
 * Input History Modal Component
 *
 * Fuzzy search modal for input history (Ctrl+R)
 * Ported from V1 inputhistory.ts
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Fuse from 'fuse.js';
import type { InputHistoryEntry } from '../../../types';
import '../styles/theme.css';

export interface InputHistoryModalProps {
  isOpen: boolean;
  entries: InputHistoryEntry[];
  onClose: () => void;
  onSelect: (message: string) => void;
}

export function InputHistoryModal({
  isOpen,
  entries,
  onClose,
  onSelect,
}: InputHistoryModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [filteredResults, setFilteredResults] = useState<InputHistoryEntry[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);

  // Initialize Fuse.js for fuzzy search
  const fuse = useMemo(() => {
    return new Fuse(entries, {
      keys: ['message'],
      threshold: 0.3,
      includeMatches: true,
      shouldSort: true,
    });
  }, [entries]);

  // Perform search when query changes
  useEffect(() => {
    if (searchQuery.trim() === '') {
      // Show all history (newest first)
      setFilteredResults([...entries]);
    } else {
      // Fuzzy search
      const results = fuse.search(searchQuery);
      setFilteredResults(results.map((r) => r.item));
    }
    setSelectedIndex(-1);
  }, [searchQuery, entries, fuse]);

  // Focus search input when modal opens
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedIndex(-1);
      setTimeout(() => searchInputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          moveSelection(1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          moveSelection(-1);
          break;
        case 'Enter':
          e.preventDefault();
          if (selectedIndex >= 0 && selectedIndex < filteredResults.length) {
            handleSelect(selectedIndex);
          } else if (filteredResults.length > 0) {
            handleSelect(0);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredResults, onClose]);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex >= 0 && resultsContainerRef.current) {
      const items = resultsContainerRef.current.querySelectorAll('.history-item');
      if (items[selectedIndex]) {
        items[selectedIndex].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  const moveSelection = (delta: number) => {
    if (filteredResults.length === 0) return;

    let newIndex = selectedIndex + delta;

    if (newIndex < 0) {
      newIndex = filteredResults.length - 1;
    } else if (newIndex >= filteredResults.length) {
      newIndex = 0;
    }

    setSelectedIndex(newIndex);
  };

  const handleSelect = (index: number) => {
    if (index < 0 || index >= filteredResults.length) return;

    const selected = filteredResults[index];
    onSelect(selected.message);
  };

  const formatTimestamp = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) {
      return 'Just now';
    } else if (minutes < 60) {
      return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
    } else if (hours < 24) {
      return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return `${days} days ago`;
    } else {
      return new Date(timestamp).toLocaleDateString();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-2xl mx-4 bg-card border border-border rounded-lg shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border bg-secondary/30">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-card-foreground">
              Search Input History
            </h2>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground transition-colors"
              title="Close (Esc)"
            >
              ✕
            </button>
          </div>

          {/* Search Input */}
          <div className="mt-3">
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type to search..."
              className="input-primary w-full px-3 py-2 text-sm rounded-md"
            />
          </div>
        </div>

        {/* Results */}
        <div
          ref={resultsContainerRef}
          className="max-h-96 overflow-y-auto"
        >
          {filteredResults.length === 0 ? (
            <div className="px-4 py-8 text-center text-muted-foreground text-sm">
              No matching history found
            </div>
          ) : (
            filteredResults.map((entry, index) => (
              <div
                key={`${entry.timestamp}-${index}`}
                className={`history-item px-4 py-3 border-b border-border cursor-pointer transition-colors ${
                  index === selectedIndex
                    ? 'bg-primary/10 border-l-4 border-l-primary'
                    : 'hover:bg-secondary/50'
                }`}
                onClick={() => handleSelect(index)}
              >
                <div className="text-sm text-foreground line-clamp-2 break-words">
                  {entry.message}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {formatTimestamp(entry.timestamp)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-border bg-secondary/20">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {filteredResults.length} result{filteredResults.length !== 1 ? 's' : ''}
            </span>
            <span>
              ↑↓ Navigate • Enter Select • Esc Close
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
