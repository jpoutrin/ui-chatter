/**
 * Tests for useElementSelection hook
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useElementSelection } from '../src/pages/sidepanel-v2/hooks/useElementSelection';
import type { CapturedElement } from '../src/types';

const mockElement: CapturedElement = {
  element: {
    tagName: 'div',
    id: 'test-element',
    classList: ['test-class'],
    textContent: 'Test content',
    attributes: {},
    boundingBox: { x: 0, y: 0, width: 100, height: 100 },
    xpath: '//*[@id="test-element"]',
    cssSelector: '#test-element',
  },
  ancestors: [],
  page: {
    url: 'https://example.com',
    title: 'Test Page',
  },
};

describe('useElementSelection', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Mock chrome.tabs.query
    (global.chrome.tabs.query as jest.Mock).mockResolvedValue([
      { id: 123, url: 'https://example.com' },
    ]);

    // Mock chrome.tabs.sendMessage
    (global.chrome.tabs.sendMessage as jest.Mock).mockResolvedValue({ active: true });

    // Mock chrome.scripting
    (global.chrome.scripting.insertCSS as jest.Mock).mockResolvedValue(undefined);
    (global.chrome.scripting.executeScript as jest.Mock).mockResolvedValue(undefined);
  });

  it('initializes with no element and click mode inactive', () => {
    const { result } = renderHook(() => useElementSelection());

    expect(result.current.elementContext).toBeNull();
    expect(result.current.isClickModeActive).toBe(false);
  });

  it('toggles click mode when toggleClickMode is called', async () => {
    const { result } = renderHook(() => useElementSelection());

    await act(async () => {
      await result.current.toggleClickMode();
    });

    expect(global.chrome.tabs.sendMessage).toHaveBeenCalledWith(
      123,
      { type: 'toggle_click_mode' }
    );
    expect(result.current.isClickModeActive).toBe(true);
  });

  it('receives element captured message and updates state', async () => {
    const { result } = renderHook(() => useElementSelection());

    // Get the message listener that was registered
    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    // Simulate element captured message
    act(() => {
      messageListener({
        type: 'element_captured',
        context: mockElement,
      });
    });

    await waitFor(() => {
      expect(result.current.elementContext).toEqual(mockElement);
      expect(result.current.isClickModeActive).toBe(false); // Auto-deactivates
    });
  });

  it('clears element when clearElement is called', async () => {
    const { result } = renderHook(() => useElementSelection());

    // Get the message listener
    const messageListener = (global.chrome.runtime.onMessage.addListener as jest.Mock).mock
      .calls[0][0];

    // Set element first
    act(() => {
      messageListener({
        type: 'element_captured',
        context: mockElement,
      });
    });

    await waitFor(() => {
      expect(result.current.elementContext).toEqual(mockElement);
    });

    // Clear element
    act(() => {
      result.current.clearElement();
    });

    expect(result.current.elementContext).toBeNull();
  });

  it('injects content script when not loaded', async () => {
    // Mock sendMessage to fail first time (script not loaded)
    (global.chrome.tabs.sendMessage as jest.Mock)
      .mockRejectedValueOnce(new Error('Script not loaded'))
      .mockResolvedValueOnce({ active: true });

    const { result } = renderHook(() => useElementSelection());

    await act(async () => {
      await result.current.toggleClickMode();
    });

    // Should inject CSS and JS
    expect(global.chrome.scripting.insertCSS).toHaveBeenCalledWith({
      target: { tabId: 123 },
      files: ['content.css'],
    });

    expect(global.chrome.scripting.executeScript).toHaveBeenCalledWith({
      target: { tabId: 123 },
      files: ['content.js'],
    });

    // Should retry sending message
    expect(global.chrome.tabs.sendMessage).toHaveBeenCalledTimes(2);
  });

  it('handles error when no active tab', async () => {
    (global.chrome.tabs.query as jest.Mock).mockResolvedValue([]);

    const consoleError = jest.spyOn(console, 'error').mockImplementation();

    const { result } = renderHook(() => useElementSelection());

    await act(async () => {
      await result.current.toggleClickMode();
    });

    expect(consoleError).toHaveBeenCalledWith(
      '[ElementSelection] No active tab found'
    );

    consoleError.mockRestore();
  });

  it('removes listener on unmount', () => {
    const { unmount } = renderHook(() => useElementSelection());

    unmount();

    expect(global.chrome.runtime.onMessage.removeListener).toHaveBeenCalled();
  });
});
