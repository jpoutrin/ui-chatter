/**
 * Command Completion Dropdown Component
 *
 * Renders autocomplete dropdown for slash commands:
 * - Portal-based rendering (escapes composer container)
 * - Positioned above input using getBoundingClientRect()
 * - Tailwind styling matching v2 theme
 * - Empty states: no session, no matches, loading
 */

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { CommandSuggestion } from '../../../types';

export interface CommandCompletionDropdownProps {
  isVisible: boolean;
  suggestions: CommandSuggestion[];
  selectedIndex: number;
  sessionId: string | null;
  inputRef: React.RefObject<HTMLTextAreaElement>;
  onSelect: (index: number) => void;
  onClose: () => void;
}

export function CommandCompletionDropdown({
  isVisible,
  suggestions,
  selectedIndex,
  sessionId,
  inputRef,
  onSelect,
  onClose,
}: CommandCompletionDropdownProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Position dropdown above input
  useEffect(() => {
    if (!isVisible || !inputRef.current || !dropdownRef.current) return;

    const inputRect = inputRef.current.getBoundingClientRect();
    const dropdown = dropdownRef.current;

    // Position above the input box
    dropdown.style.bottom = `${window.innerHeight - inputRect.top + 4}px`;
    dropdown.style.top = 'auto';
    dropdown.style.left = `${inputRect.left}px`;
    dropdown.style.width = `${Math.max(inputRect.width, 300)}px`;
  }, [isVisible, inputRef]);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex < 0 || !dropdownRef.current) return;

    const items = dropdownRef.current.querySelectorAll('[data-index]');
    const selectedItem = items[selectedIndex] as HTMLElement;
    if (selectedItem) {
      selectedItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedIndex]);

  // Click outside to close
  useEffect(() => {
    if (!isVisible) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        event.target !== inputRef.current
      ) {
        onClose();
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isVisible, inputRef, onClose]);

  if (!isVisible) return null;

  // Render empty states
  const renderEmptyState = () => {
    if (!sessionId) {
      return (
        <div className="px-4 py-3 text-sm text-muted-foreground text-center">
          Connecting to session... Please wait.
        </div>
      );
    }

    if (suggestions.length === 0) {
      return (
        <div className="px-4 py-3 text-sm text-muted-foreground text-center">
          No matching commands found
        </div>
      );
    }

    return null;
  };

  const emptyState = renderEmptyState();

  return createPortal(
    <div
      ref={dropdownRef}
      className="fixed z-[9999] bg-card border border-border rounded-lg shadow-lg max-h-96 overflow-y-auto"
      style={{ display: 'block' }}
    >
      {emptyState ? (
        emptyState
      ) : (
        <div className="py-1">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              data-index={index}
              className={`w-full text-left px-4 py-2.5 transition-colors ${
                index === selectedIndex
                  ? 'bg-accent text-accent-foreground'
                  : 'hover:bg-accent/50'
              }`}
              onMouseDown={(e) => {
                // Use mousedown instead of click to prevent blur
                e.preventDefault();
                onSelect(index);
              }}
            >
              <div className="font-medium text-sm text-foreground">
                {suggestion.command}
              </div>
              {suggestion.description && (
                <div className="text-xs text-muted-foreground mt-0.5">
                  {suggestion.description}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}
