/**
 * Tests for SessionDropdown component
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { SessionDropdown, type Session } from '../src/pages/sidepanel-v2/components/SessionDropdown';

const mockSessions: Session[] = [
  {
    id: 'session-1',
    title: 'First Session',
    timestamp: Date.now() - 3600000, // 1 hour ago
    messageCount: 5,
    pageUrl: 'https://example.com',
  },
  {
    id: 'session-2',
    title: 'Second Session',
    timestamp: Date.now() - 86400000, // 1 day ago
    messageCount: 10,
    pageUrl: 'https://test.com',
  },
  {
    id: 'session-3',
    title: 'Third Session',
    timestamp: Date.now() - 604800000, // 1 week ago
    messageCount: 3,
  },
];

describe('SessionDropdown', () => {
  const mockOnSessionSelect = jest.fn();
  const mockOnNewSession = jest.fn();
  const mockOnDeleteSession = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock chrome.runtime.sendMessage for session loading
    (global.chrome.runtime.sendMessage as jest.Mock).mockImplementation(
      (message: any, callback: any) => {
        if (message.type === 'get_sessions') {
          callback({ sessions: mockSessions });
        }
        return true;
      }
    );
  });

  it('renders dropdown button', () => {
    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    expect(screen.getByText('Current Session')).toBeInTheDocument();
  });

  it('displays current session title when provided', () => {
    render(
      <SessionDropdown
        currentSessionId="session-1"
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    // Wait for sessions to load
    waitFor(() => {
      expect(screen.getByText('First Session')).toBeInTheDocument();
    });
  });

  it('opens dropdown when clicked', async () => {
    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    const button = screen.getByRole('button', { expanded: false });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText('Sessions')).toBeInTheDocument();
    });
  });

  it('loads sessions on mount', async () => {
    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    await waitFor(() => {
      expect(global.chrome.runtime.sendMessage).toHaveBeenCalledWith(
        { type: 'get_sessions' },
        expect.any(Function)
      );
    });
  });

  it('calls onSessionSelect when session is clicked', async () => {
    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    // Open dropdown
    const button = screen.getByRole('button');
    fireEvent.click(button);

    // Wait for sessions to load and click one
    await waitFor(() => {
      const sessionButton = screen.getByText('First Session');
      fireEvent.click(sessionButton);
    });

    expect(mockOnSessionSelect).toHaveBeenCalledWith('session-1');
  });

  it('calls onNewSession when new button is clicked', async () => {
    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    // Open dropdown
    fireEvent.click(screen.getByRole('button'));

    // Click new session button
    await waitFor(() => {
      const newButton = screen.getByTitle('New session');
      fireEvent.click(newButton);
    });

    expect(mockOnNewSession).toHaveBeenCalled();
  });

  it('formats timestamps correctly', async () => {
    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
      // 1 hour ago should show as "1h ago"
      expect(screen.getByText(/1h ago/)).toBeInTheDocument();
      // 1 day ago should show as "1d ago"
      expect(screen.getByText(/1d ago/)).toBeInTheDocument();
    });
  });

  it('displays message count for each session', async () => {
    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
      expect(screen.getByText('5 messages')).toBeInTheDocument();
      expect(screen.getByText('10 messages')).toBeInTheDocument();
      expect(screen.getByText('3 messages')).toBeInTheDocument();
    });
  });

  it('displays page URL when available', async () => {
    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
      expect(screen.getByText('https://example.com')).toBeInTheDocument();
      expect(screen.getByText('https://test.com')).toBeInTheDocument();
    });
  });

  it('highlights current session', async () => {
    const { container } = render(
      <SessionDropdown
        currentSessionId="session-2"
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
      const sessionButtons = container.querySelectorAll('button');
      const currentSessionButton = Array.from(sessionButtons).find((btn) =>
        btn.textContent?.includes('Second Session')
      );
      expect(currentSessionButton?.className).toContain('bg-accent');
    });
  });

  it('shows empty state when no sessions', async () => {
    (global.chrome.runtime.sendMessage as jest.Mock).mockImplementation(
      (message: any, callback: any) => {
        if (message.type === 'get_sessions') {
          callback({ sessions: [] });
        }
        return true;
      }
    );

    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
      expect(screen.getByText('No sessions yet')).toBeInTheDocument();
    });
  });

  it('closes dropdown when backdrop is clicked', async () => {
    render(
      <SessionDropdown
        onSessionSelect={mockOnSessionSelect}
        onNewSession={mockOnNewSession}
      />
    );

    // Open dropdown
    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
      expect(screen.getByText('Sessions')).toBeInTheDocument();
    });

    // Click backdrop
    const backdrop = document.querySelector('.fixed.inset-0');
    if (backdrop) {
      fireEvent.click(backdrop);
    }

    await waitFor(() => {
      expect(screen.queryByText('Sessions')).not.toBeInTheDocument();
    });
  });
});
