/**
 * Tool Activity Panel Component
 *
 * Displays active tool executions with status and expandable details
 */

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Loader2, CheckCircle, XCircle, Clock, X } from 'lucide-react';
import type { ToolActivity, ToolStatus } from '../hooks/useToolActivity';

export interface ToolActivityPanelProps {
  tools: Map<string, ToolActivity>;
  onClearCompleted?: () => void;
  onClearFailed?: () => void;
  onDismissTool?: (toolId: string) => void;
}

export function ToolActivityPanel({ tools, onClearCompleted, onClearFailed, onDismissTool }: ToolActivityPanelProps) {
  const [expandedTools, setExpandedTools] = useState<Set<string>>(new Set());

  if (tools.size === 0) {
    return null;
  }

  const toolsArray = Array.from(tools.values());
  const completed = toolsArray.filter((t) => t.status === 'completed').length;
  const executing = toolsArray.filter((t) => t.status === 'executing').length;
  const pending = toolsArray.filter((t) => t.status === 'pending').length;
  const failed = toolsArray.filter((t) => t.status === 'failed').length;

  const toggleExpanded = (toolId: string) => {
    setExpandedTools((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(toolId)) {
        newSet.delete(toolId);
      } else {
        newSet.add(toolId);
      }
      return newSet;
    });
  };

  return (
    <div className="border-b border-border bg-accent/30 px-4 py-3">
      {/* Summary */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3 text-sm">
          <span className="font-medium text-card-foreground">Tool Activity:</span>
          {executing > 0 && (
            <span className="flex items-center gap-1 text-primary">
              <Loader2 className="h-3 w-3 animate-spin" />
              {executing} executing
            </span>
          )}
          {pending > 0 && (
            <span className="flex items-center gap-1 text-muted-foreground">
              <Clock className="h-3 w-3" />
              {pending} pending
            </span>
          )}
          {completed > 0 && (
            <span className="flex items-center gap-1 text-success">
              <CheckCircle className="h-3 w-3" />
              {completed} completed
            </span>
          )}
          {failed > 0 && (
            <span className="flex items-center gap-1 text-destructive">
              <XCircle className="h-3 w-3" />
              {failed} failed
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {completed > 0 && onClearCompleted && (
            <button
              onClick={onClearCompleted}
              className="btn-ghost text-xs px-2 py-1 rounded transition-colors"
            >
              Clear Completed
            </button>
          )}
          {failed > 0 && onClearFailed && (
            <button
              onClick={onClearFailed}
              className="btn-ghost text-xs px-2 py-1 rounded transition-colors text-destructive"
            >
              Clear Failed
            </button>
          )}
        </div>
      </div>

      {/* Tool List */}
      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {toolsArray.map((tool) => (
          <ToolItem
            key={tool.id}
            tool={tool}
            isExpanded={expandedTools.has(tool.id)}
            onToggleExpanded={() => toggleExpanded(tool.id)}
            onDismiss={onDismissTool}
          />
        ))}
      </div>
    </div>
  );
}

interface ToolItemProps {
  tool: ToolActivity;
  isExpanded: boolean;
  onToggleExpanded: () => void;
  onDismiss?: (toolId: string) => void;
}

function ToolItem({ tool, isExpanded, onToggleExpanded, onDismiss }: ToolItemProps) {
  const statusIcon = getStatusIcon(tool.status);
  const statusColor = getStatusColor(tool.status);

  const canDismiss = tool.status === 'completed' || tool.status === 'failed';

  return (
    <div className="border border-border rounded-lg bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center">
        <button
          onClick={onToggleExpanded}
          className="flex-1 flex items-center gap-2 px-3 py-2 hover:bg-accent transition-colors"
        >
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          )}

          <div className={`flex-shrink-0 ${statusColor}`}>
            {statusIcon}
          </div>

          <div className="flex-1 text-left min-w-0">
            <div className="text-sm font-medium text-card-foreground truncate">
              {tool.name}
            </div>
            {tool.inputSummary && (
              <div className="text-xs text-muted-foreground truncate">
                {tool.inputSummary}
              </div>
            )}
          </div>

          {tool.durationMs !== undefined && tool.status === 'completed' && (
            <div className="text-xs text-muted-foreground flex-shrink-0">
              {formatDuration(tool.durationMs)}
            </div>
          )}
        </button>

        {canDismiss && onDismiss && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDismiss(tool.id);
            }}
            className="px-2 py-2 hover:bg-accent transition-colors text-muted-foreground hover:text-card-foreground"
            title="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Details (Expanded) */}
      {isExpanded && (
        <div className="border-t border-border px-3 py-2 space-y-2 bg-muted/30">
          {/* Input */}
          {tool.input && (
            <div>
              <div className="text-xs font-medium text-card-foreground mb-1">Input:</div>
              <pre className="text-xs bg-muted p-2 rounded overflow-x-auto max-h-40">
                {JSON.stringify(tool.input, null, 2)}
              </pre>
            </div>
          )}

          {/* Output */}
          {tool.output !== undefined && (
            <div>
              <div className="text-xs font-medium text-card-foreground mb-1">
                Output:
                {tool.outputSummary && (
                  <span className="ml-2 font-normal text-muted-foreground">
                    {tool.outputSummary}
                  </span>
                )}
              </div>
              <pre className="text-xs bg-muted p-2 rounded overflow-x-auto max-h-40">
                {typeof tool.output === 'string'
                  ? tool.output
                  : JSON.stringify(tool.output, null, 2)}
              </pre>
            </div>
          )}

          {/* Duration */}
          {tool.durationMs !== undefined && (
            <div className="text-xs text-muted-foreground">
              Duration: {formatDuration(tool.durationMs)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getStatusIcon(status: ToolStatus): React.ReactNode {
  switch (status) {
    case 'pending':
      return <Clock className="h-4 w-4" />;
    case 'executing':
      return <Loader2 className="h-4 w-4 animate-spin" />;
    case 'completed':
      return <CheckCircle className="h-4 w-4" />;
    case 'failed':
      return <XCircle className="h-4 w-4" />;
    default:
      return null;
  }
}

function getStatusColor(status: ToolStatus): string {
  switch (status) {
    case 'pending':
      return 'text-muted-foreground';
    case 'executing':
      return 'text-primary';
    case 'completed':
      return 'text-success';
    case 'failed':
      return 'text-destructive';
    default:
      return 'text-muted-foreground';
  }
}

function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  const seconds = (ms / 1000).toFixed(1);
  return `${seconds}s`;
}
