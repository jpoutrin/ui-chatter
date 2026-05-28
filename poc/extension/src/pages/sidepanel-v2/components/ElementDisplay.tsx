/**
 * ElementDisplay Component
 *
 * Shows the currently selected element from the page with its context
 */

import React from 'react';
import { X } from 'lucide-react';
import type { CapturedElement } from '../../../types';

export interface ElementDisplayProps {
  element: CapturedElement | null;
  onClear: () => void;
}

export function ElementDisplay({ element, onClear }: ElementDisplayProps) {
  if (!element) {
    return null;
  }

  const el = element.element;
  const tag = `<${el.tagName}${el.id ? ` id="${el.id}"` : ''}${
    el.classList.length ? ` class="${el.classList.join(' ')}"` : ''
  }>`;

  return (
    <div className="border-b border-border bg-accent/50 px-4 py-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-xs font-medium text-muted-foreground mb-1">
            Selected Element
          </div>
          <div className="flex items-center gap-2">
            <code className="text-xs bg-muted px-2 py-1 rounded font-mono text-foreground truncate block">
              {tag}
            </code>
          </div>
          {el.textContent && (
            <div className="mt-1 text-xs text-muted-foreground truncate">
              "{el.textContent.substring(0, 100)}
              {el.textContent.length > 100 ? '...' : ''}"
            </div>
          )}
        </div>
        <button
          onClick={onClear}
          className="btn-ghost rounded p-1 hover:bg-destructive/10 hover:text-destructive transition-colors"
          title="Clear selected element"
          aria-label="Clear selected element"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
