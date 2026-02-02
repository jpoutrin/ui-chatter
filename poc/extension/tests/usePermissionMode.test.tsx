/**
 * Tests for usePermissionMode hook
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { renderHook, act, waitFor } from '@testing-library/react';
import { usePermissionMode } from '../src/pages/sidepanel-v2/hooks/usePermissionMode';

describe('usePermissionMode', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('initializes with plan mode by default', () => {
    const { result } = renderHook(() => usePermissionMode());
    expect(result.current.mode).toBe('plan');
  });

  it('loads mode from storage', async () => {
    (global.chrome.storage.local.get as jest.Mock).mockImplementation((keys, callback) => {
      callback({ permissionMode: 'bypassPermissions' });
    });

    const { result } = renderHook(() => usePermissionMode());

    await waitFor(() => {
      expect(result.current.mode).toBe('bypassPermissions');
    });
  });

  it('sets mode and saves to storage', async () => {
    const { result } = renderHook(() => usePermissionMode());

    await act(async () => {
      await result.current.setMode('acceptEdits');
    });

    expect(result.current.mode).toBe('acceptEdits');
    expect(global.chrome.storage.local.set).toHaveBeenCalledWith({
      permissionMode: 'acceptEdits',
    });
  });

  it('sends permission_mode_changed message to background', async () => {
    const { result } = renderHook(() => usePermissionMode());

    await act(async () => {
      await result.current.setMode('bypassPermissions');
    });

    expect(global.chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: 'permission_mode_changed',
      mode: 'bypassPermissions',
    });
  });

  it('triggers callback when mode changes with showMessage', async () => {
    const mockCallback = jest.fn();
    const { result } = renderHook(() => usePermissionMode(mockCallback));

    await act(async () => {
      await result.current.setMode('acceptEdits', true);
    });

    expect(mockCallback).toHaveBeenCalledWith(
      'acceptEdits',
      'Conversation mode changed to: Balanced'
    );
  });

  it('does not trigger callback when showMessage is false', async () => {
    const mockCallback = jest.fn();
    const { result } = renderHook(() => usePermissionMode(mockCallback));

    await act(async () => {
      await result.current.setMode('acceptEdits', false);
    });

    expect(mockCallback).not.toHaveBeenCalled();
  });

  it('cycles through modes correctly', async () => {
    const { result } = renderHook(() => usePermissionMode());

    // Set to plan mode explicitly first
    await act(async () => {
      await result.current.setMode('plan');
    });
    expect(result.current.mode).toBe('plan');

    // Cycle to bypassPermissions
    await act(async () => {
      await result.current.cycleMode();
    });
    expect(result.current.mode).toBe('bypassPermissions');

    // Cycle to acceptEdits
    await act(async () => {
      await result.current.cycleMode();
    });
    expect(result.current.mode).toBe('acceptEdits');

    // Cycle back to plan
    await act(async () => {
      await result.current.cycleMode();
    });
    expect(result.current.mode).toBe('plan');
  });

  it('gets mode config for current mode', async () => {
    const { result } = renderHook(() => usePermissionMode());

    // Set to plan mode explicitly
    await act(async () => {
      await result.current.setMode('plan');
    });

    const config = result.current.getModeConfig();
    expect(config.label).toBe('Planning');
    expect(config.icon).toBe('⏸');
  });

  it('gets mode config for specific mode', () => {
    const { result } = renderHook(() => usePermissionMode());

    const config = result.current.getModeConfig('bypassPermissions');
    expect(config.label).toBe('Fast');
    expect(config.icon).toBe('⚠');
  });

  it('handles plan approval auto-switch', async () => {
    const mockCallback = jest.fn();
    const { result } = renderHook(() => usePermissionMode(mockCallback));

    // Set to plan mode first
    await act(async () => {
      await result.current.setMode('plan');
    });

    // Handle plan approval
    await act(async () => {
      await result.current.handlePlanApproval();
    });

    expect(result.current.mode).toBe('acceptEdits');
    expect(mockCallback).toHaveBeenCalledWith(
      'acceptEdits',
      '✅ Plan approved! Switched to Balanced mode for implementation.'
    );
  });

  it('does not auto-switch when not in plan mode', async () => {
    const { result } = renderHook(() => usePermissionMode());

    // Set to balanced mode
    await act(async () => {
      await result.current.setMode('acceptEdits');
    });

    const modeBefore = result.current.mode;

    // Handle plan approval (should not switch)
    await act(async () => {
      await result.current.handlePlanApproval();
    });

    expect(result.current.mode).toBe(modeBefore);
  });

  it('ignores invalid mode', async () => {
    const { result } = renderHook(() => usePermissionMode());

    const modeBefore = result.current.mode;

    await act(async () => {
      await result.current.setMode('invalid-mode' as any);
    });

    expect(result.current.mode).toBe(modeBefore);
  });
});
