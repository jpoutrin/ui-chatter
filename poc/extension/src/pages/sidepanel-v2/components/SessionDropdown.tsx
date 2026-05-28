/**
 * Session Dropdown Component
 *
 * Displays available sessions and allows switching between them
 */

import React, { useState, useEffect } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';

export interface Session {
  id: string;
  title: string;
  timestamp: number;
  messageCount: number;
  tabId?: number;
  pageUrl?: string;
}

export interface SessionDropdownProps {
  currentSessionId?: string;
  onSessionSelect: (sessionId: string) => void;
  onNewSession: () => void;
  onDeleteSession?: (sessionId: string) => void;
}

export function SessionDropdown({
  currentSessionId,
  onSessionSelect,
  onNewSession,
  onDeleteSession,
}: SessionDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setLoading(true);
      // Request session list from background script
      const response = await new Promise<{ sessions: Session[] }>((resolve) => {
        chrome.runtime.sendMessage({ type: 'get_sessions' }, (response) => {
          resolve(response || { sessions: [] });
        });
      });

      setSessions(response.sessions || []);
    } catch (error) {
      console.error('[SessionDropdown] Failed to load sessions:', error);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const currentSession = sessions.find((s) => s.id === currentSessionId);

  const handleSessionClick = (sessionId: string) => {
    onSessionSelect(sessionId);
    setIsOpen(false);
  };

  const handleDeleteClick = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    if (onDeleteSession && confirm('Delete this session?')) {
      onDeleteSession(sessionId);
      loadSessions();
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = Date.now();
    const diff = now - timestamp;

    // Less than 1 hour
    if (diff < 3600000) {
      const mins = Math.floor(diff / 60000);
      return mins === 0 ? 'Just now' : `${mins}m ago`;
    }

    // Less than 24 hours
    if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000);
      return `${hours}h ago`;
    }

    // Less than 7 days
    if (diff < 604800000) {
      const days = Math.floor(diff / 86400000);
      return `${days}d ago`;
    }

    // Otherwise show date
    return date.toLocaleDateString();
  };

  return (
    <div className="relative">
      {/* Dropdown button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-1.5 text-sm text-secondary-foreground transition-colors hover:bg-secondary/80"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span className="truncate max-w-[150px]">
          {currentSession?.title || 'Current Session'}
        </span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown menu */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          {/* Menu */}
          <div className="absolute right-0 top-full z-20 mt-2 w-80 rounded-lg border border-border bg-popover shadow-lg">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h3 className="text-sm font-semibold text-popover-foreground">
                Sessions
              </h3>
              <button
                onClick={() => {
                  onNewSession();
                  setIsOpen(false);
                }}
                className="btn-ghost flex items-center gap-1.5 rounded px-2 py-1 text-xs transition-colors"
                title="New session"
              >
                <Plus className="h-4 w-4" />
                New
              </button>
            </div>

            {/* Session list */}
            <div className="max-h-96 overflow-y-auto">
              {loading ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Loading sessions...
                </div>
              ) : sessions.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No sessions yet
                </div>
              ) : (
                sessions.map((session) => (
                  <button
                    key={session.id}
                    onClick={() => handleSessionClick(session.id)}
                    className={`w-full border-b border-border px-4 py-3 text-left transition-colors hover:bg-accent ${
                      session.id === currentSessionId ? 'bg-accent' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="truncate text-sm font-medium text-popover-foreground">
                          {session.title}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{session.messageCount} messages</span>
                          <span>•</span>
                          <span>{formatTimestamp(session.timestamp)}</span>
                        </div>
                        {session.pageUrl && (
                          <div className="mt-1 truncate text-xs text-muted-foreground">
                            {session.pageUrl}
                          </div>
                        )}
                      </div>

                      {onDeleteSession && session.id !== currentSessionId && (
                        <button
                          onClick={(e) => handleDeleteClick(e, session.id)}
                          className="btn-ghost rounded p-1 opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                          title="Delete session"
                          aria-label="Delete session"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
