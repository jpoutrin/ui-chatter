/**
 * Permission Mode Selector Component
 *
 * Displays and allows switching between permission modes:
 * - Plan (⏸️) - Review everything
 * - Fast (⚠️) - Auto-approve all
 * - Balanced (▶️) - Auto-approve edits
 */

import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { PermissionMode } from '../../../types';
import type { ModeConfig } from '../hooks/usePermissionMode';
import { MODE_CONFIGS } from '../hooks/usePermissionMode';

export interface PermissionModeSelectorProps {
  currentMode: PermissionMode;
  onModeChange: (mode: PermissionMode) => void;
}

export function PermissionModeSelector({
  currentMode,
  onModeChange,
}: PermissionModeSelectorProps) {
  const config = MODE_CONFIGS[currentMode];

  return (
    <div className="relative inline-block">
      <div className="flex items-center gap-2">
        <span className="text-lg" title={config.label}>
          {config.icon}
        </span>
        <select
          value={currentMode}
          onChange={(e) => onModeChange(e.target.value as PermissionMode)}
          className="appearance-none bg-secondary text-secondary-foreground rounded-lg px-3 py-1.5 pr-8 text-sm font-medium cursor-pointer hover:bg-secondary/80 transition-colors border border-border"
        >
          {(Object.keys(MODE_CONFIGS) as PermissionMode[]).map((mode) => {
            const modeConfig = MODE_CONFIGS[mode];
            return (
              <option key={mode} value={mode}>
                {modeConfig.icon} {modeConfig.label}
              </option>
            );
          })}
        </select>
        <ChevronDown className="h-4 w-4 absolute right-2 pointer-events-none text-secondary-foreground" />
      </div>
    </div>
  );
}
