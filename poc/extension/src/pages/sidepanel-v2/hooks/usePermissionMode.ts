/**
 * Hook for managing permission modes
 *
 * Handles:
 * - Current permission mode (plan, bypassPermissions, acceptEdits)
 * - Mode persistence in chrome.storage
 * - Mode switching and cycling
 * - Notifying background script of mode changes
 */

import { useState, useEffect, useCallback } from 'react';
import type { PermissionMode } from '../../../types';

export interface ModeConfig {
  icon: string;
  label: string;
  description: string;
}

export const MODE_CONFIGS: Record<PermissionMode, ModeConfig> = {
  plan: {
    icon: '⏸',
    label: 'Planning',
    description: 'Review and approve everything before execution',
  },
  bypassPermissions: {
    icon: '⚠',
    label: 'Fast',
    description: 'Auto-approve all actions (use with caution)',
  },
  acceptEdits: {
    icon: '▶',
    label: 'Balanced',
    description: 'Auto-approve edits, ask for other tools',
  },
};

export interface UsePermissionModeResult {
  mode: PermissionMode;
  setMode: (mode: PermissionMode, showMessage?: boolean) => Promise<void>;
  cycleMode: () => Promise<void>;
  getModeConfig: (mode?: PermissionMode) => ModeConfig;
  handlePlanApproval: () => Promise<void>;
}

const MODES: PermissionMode[] = ['plan', 'bypassPermissions', 'acceptEdits'];

export function usePermissionMode(
  onModeChange?: (mode: PermissionMode, message?: string) => void
): UsePermissionModeResult {
  const [mode, setModeState] = useState<PermissionMode>('plan');

  // Load mode from storage on mount
  useEffect(() => {
    chrome.storage.local.get(['permissionMode'], (result) => {
      const savedMode = result.permissionMode || 'plan';
      if (isValidMode(savedMode)) {
        setModeState(savedMode);
        console.log('[PermissionMode] Loaded from storage:', savedMode);
      }
    });
  }, []);

  const setMode = useCallback(
    async (newMode: PermissionMode, showMessage: boolean = false) => {
      if (!isValidMode(newMode)) {
        console.error('[PermissionMode] Invalid mode:', newMode);
        return;
      }

      // Update state
      setModeState(newMode);

      // Save to storage
      try {
        await chrome.storage.local.set({ permissionMode: newMode });
      } catch (error) {
        console.error('[PermissionMode] Failed to save to storage:', error);
      }

      // Notify background script
      chrome.runtime.sendMessage({
        type: 'permission_mode_changed',
        mode: newMode,
      });

      // Trigger callback
      if (onModeChange && showMessage) {
        const config = MODE_CONFIGS[newMode];
        onModeChange(newMode, `Conversation mode changed to: ${config.label}`);
      }

      console.log('[PermissionMode] Set to:', newMode);
    },
    [onModeChange]
  );

  const cycleMode = useCallback(async () => {
    const currentIndex = MODES.indexOf(mode);
    const nextIndex = (currentIndex + 1) % MODES.length;
    const nextMode = MODES[nextIndex];
    await setMode(nextMode, true);
  }, [mode, setMode]);

  const getModeConfig = useCallback(
    (targetMode?: PermissionMode) => {
      return MODE_CONFIGS[targetMode || mode];
    },
    [mode]
  );

  const handlePlanApproval = useCallback(async () => {
    if (mode === 'plan') {
      console.log('[PlanApproval] Auto-switching from plan to balanced mode');
      await setMode('acceptEdits', false);
      if (onModeChange) {
        onModeChange(
          'acceptEdits',
          '✅ Plan approved! Switched to Balanced mode for implementation.'
        );
      }
    }
  }, [mode, setMode, onModeChange]);

  return {
    mode,
    setMode,
    cycleMode,
    getModeConfig,
    handlePlanApproval,
  };
}

function isValidMode(mode: unknown): mode is PermissionMode {
  return MODES.includes(mode as PermissionMode);
}
