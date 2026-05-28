/**
 * Tests for useInputHistory hook
 */

import { describe, it, expect, jest } from '@jest/globals';
import { renderHook, act } from '@testing-library/react';
import { useInputHistory } from '../src/pages/sidepanel-v2/hooks/useInputHistory';

describe('useInputHistory', () => {
  it('initializes with empty history', () => {
    const { result } = renderHook(() => useInputHistory());

    const value = result.current.navigateHistory('up', 'current');
    expect(value).toBe('current');
  });

  it('adds messages to history', () => {
    const { result } = renderHook(() => useInputHistory());

    act(() => {
      result.current.addToHistory('First message');
      result.current.addToHistory('Second message');
    });

    // Navigate up to get most recent
    const value = result.current.navigateHistory('up', '');
    expect(value).toBe('Second message');
  });

  it('navigates up through history', () => {
    const { result } = renderHook(() => useInputHistory());

    act(() => {
      result.current.addToHistory('Message 1');
      result.current.addToHistory('Message 2');
      result.current.addToHistory('Message 3');
    });

    // Navigate up through history
    let value = result.current.navigateHistory('up', '');
    expect(value).toBe('Message 3');

    value = result.current.navigateHistory('up', value);
    expect(value).toBe('Message 2');

    value = result.current.navigateHistory('up', value);
    expect(value).toBe('Message 1');

    // Can't go further up
    value = result.current.navigateHistory('up', value);
    expect(value).toBe('Message 1');
  });

  it('navigates down to restore draft', () => {
    const { result } = renderHook(() => useInputHistory());

    act(() => {
      result.current.addToHistory('Old message');
    });

    // Start with a draft
    let value = result.current.navigateHistory('up', 'My draft');
    expect(value).toBe('Old message');

    // Navigate back down to draft
    value = result.current.navigateHistory('down', value);
    expect(value).toBe('My draft');
  });

  it('saves draft when starting navigation', () => {
    const { result } = renderHook(() => useInputHistory());

    act(() => {
      result.current.addToHistory('Message 1');
      result.current.addToHistory('Message 2');
    });

    // Navigate up with draft
    let value = result.current.navigateHistory('up', 'Draft message');
    expect(value).toBe('Message 2');

    // Navigate up again
    value = result.current.navigateHistory('up', value);
    expect(value).toBe('Message 1');

    // Navigate down twice to get back to draft
    value = result.current.navigateHistory('down', value);
    expect(value).toBe('Message 2');

    value = result.current.navigateHistory('down', value);
    expect(value).toBe('Draft message');
  });

  it('avoids duplicate consecutive messages', () => {
    const { result } = renderHook(() => useInputHistory());

    act(() => {
      result.current.addToHistory('Same message');
      result.current.addToHistory('Same message');
      result.current.addToHistory('Different message');
    });

    // Should have 2 messages, not 3
    let value = result.current.navigateHistory('up', '');
    expect(value).toBe('Different message');

    value = result.current.navigateHistory('up', value);
    expect(value).toBe('Same message');

    // No more messages
    value = result.current.navigateHistory('up', value);
    expect(value).toBe('Same message');
  });

  it('ignores empty messages', () => {
    const { result } = renderHook(() => useInputHistory());

    act(() => {
      result.current.addToHistory('');
      result.current.addToHistory('   ');
      result.current.addToHistory('Valid message');
    });

    const value = result.current.navigateHistory('up', '');
    expect(value).toBe('Valid message');
  });

  it('clears history', () => {
    const { result } = renderHook(() => useInputHistory());

    act(() => {
      result.current.addToHistory('Message 1');
      result.current.addToHistory('Message 2');
    });

    act(() => {
      result.current.clearHistory();
    });

    const value = result.current.navigateHistory('up', 'current');
    expect(value).toBe('current');
  });

  it('limits history to MAX_HISTORY entries', () => {
    const { result } = renderHook(() => useInputHistory());

    act(() => {
      // Add 60 messages (max is 50)
      for (let i = 0; i < 60; i++) {
        result.current.addToHistory(`Message ${i}`);
      }
    });

    // Navigate to the end
    let value = '';
    for (let i = 0; i < 60; i++) {
      value = result.current.navigateHistory('up', value);
    }

    // Should only have 50 messages (oldest is Message 10)
    expect(value).toBe('Message 10');
  });
});
