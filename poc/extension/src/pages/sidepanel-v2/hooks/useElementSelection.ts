/**
 * Hook for managing element selection from the page
 *
 * Handles:
 * - Toggling click mode on the page
 * - Receiving captured element context
 * - Clearing element selection
 */

import { useState, useEffect, useCallback } from 'react';
import type { CapturedElement, ElementCapturedBackgroundMessage } from '../../../types';

export interface UseElementSelectionResult {
  elementContext: CapturedElement | null;
  isClickModeActive: boolean;
  toggleClickMode: () => Promise<void>;
  clearElement: () => void;
}

export function useElementSelection(): UseElementSelectionResult {
  const [elementContext, setElementContext] = useState<CapturedElement | null>(null);
  const [isClickModeActive, setIsClickModeActive] = useState(false);

  // Listen for element captured messages and check for existing element on mount
  useEffect(() => {
    // Check if there's already an element in storage when mounting
    chrome.storage.local.get(['selectedElement'], (result) => {
      if (result.selectedElement) {
        console.log('[ElementSelection] Found existing element in storage on mount:', result.selectedElement);
        setElementContext(result.selectedElement as CapturedElement);
        // Clear it after reading
        chrome.storage.local.remove('selectedElement');
      }
    });

    // Existing runtime message listener
    const handleMessage = (message: ElementCapturedBackgroundMessage) => {
      if (message.type === 'element_captured') {
        console.log('[ElementSelection] Element captured via message:', message.context);
        setElementContext(message.context);
        setIsClickModeActive(false); // Click mode auto-deactivates after selection
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);

    // NEW: Also listen for storage changes (more reliable)
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes.selectedElement && changes.selectedElement.newValue) {
        const context = changes.selectedElement.newValue as CapturedElement;
        console.log('[ElementSelection] Element captured via storage:', context);
        setElementContext(context);
        setIsClickModeActive(false);

        // Clear from storage after reading
        chrome.storage.local.remove('selectedElement');
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);

    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const toggleClickMode = useCallback(async () => {
    try {
      // Get active tab
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];

      if (!tab || !tab.id) {
        console.error('[ElementSelection] No active tab found');
        return;
      }

      // Try to send message to content script
      try {
        await chrome.tabs.sendMessage(tab.id, { type: 'toggle_click_mode' });
        setIsClickModeActive((prev) => !prev);
        console.log('[ElementSelection] Click mode toggled');
      } catch (err) {
        // Content script not loaded, inject it
        console.log('[ElementSelection] Content script not loaded, injecting...');

        // Inject CSS
        await chrome.scripting.insertCSS({
          target: { tabId: tab.id },
          files: ['content.css'],
        });

        // Inject JS
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js'],
        });

        // Wait a bit for script to initialize
        await new Promise((resolve) => setTimeout(resolve, 100));

        // Try again
        await chrome.tabs.sendMessage(tab.id, { type: 'toggle_click_mode' });
        setIsClickModeActive((prev) => !prev);
        console.log('[ElementSelection] Click mode activated after injection');
      }
    } catch (err) {
      console.error('[ElementSelection] Error toggling click mode:', err);
    }
  }, []);

  const clearElement = useCallback(() => {
    setElementContext(null);
  }, []);

  return {
    elementContext,
    isClickModeActive,
    toggleClickMode,
    clearElement,
  };
}
