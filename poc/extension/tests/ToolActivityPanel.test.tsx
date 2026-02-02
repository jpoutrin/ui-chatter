/**
 * Tests for ToolActivityPanel component
 */

import { describe, it, expect, jest } from '@jest/globals';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ToolActivityPanel } from '../src/pages/sidepanel-v2/components/ToolActivityPanel';
import type { ToolActivity } from '../src/pages/sidepanel-v2/hooks/useToolActivity';

const mockTools: Map<string, ToolActivity> = new Map([
  [
    'tool-1',
    {
      id: 'tool-1',
      name: 'Edit',
      status: 'executing',
      inputSummary: 'Editing file.ts',
      input: { file: 'file.ts', content: 'new content' },
      timestamp: Date.now(),
    },
  ],
  [
    'tool-2',
    {
      id: 'tool-2',
      name: 'Read',
      status: 'completed',
      inputSummary: 'Reading config.json',
      input: { file: 'config.json' },
      outputSummary: 'File read successfully',
      output: '{"key": "value"}',
      durationMs: 1200,
      timestamp: Date.now() - 5000,
    },
  ],
  [
    'tool-3',
    {
      id: 'tool-3',
      name: 'Write',
      status: 'failed',
      inputSummary: 'Writing to readonly.txt',
      input: { file: 'readonly.txt' },
      outputSummary: 'Permission denied',
      timestamp: Date.now() - 3000,
    },
  ],
]);

describe('ToolActivityPanel', () => {
  it('does not render when tools map is empty', () => {
    const { container } = render(
      <ToolActivityPanel tools={new Map()} onClearCompleted={jest.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders tool activity summary', () => {
    render(<ToolActivityPanel tools={mockTools} onClearCompleted={jest.fn()} />);

    expect(screen.getByText('Tool Activity:')).toBeInTheDocument();
    expect(screen.getByText('1 executing')).toBeInTheDocument();
    expect(screen.getByText('1 completed')).toBeInTheDocument();
    expect(screen.getByText('1 failed')).toBeInTheDocument();
  });

  it('renders all tool items', () => {
    render(<ToolActivityPanel tools={mockTools} onClearCompleted={jest.fn()} />);

    expect(screen.getByText('Edit')).toBeInTheDocument();
    expect(screen.getByText('Read')).toBeInTheDocument();
    expect(screen.getByText('Write')).toBeInTheDocument();
  });

  it('displays tool input summaries', () => {
    render(<ToolActivityPanel tools={mockTools} onClearCompleted={jest.fn()} />);

    expect(screen.getByText('Editing file.ts')).toBeInTheDocument();
    expect(screen.getByText('Reading config.json')).toBeInTheDocument();
    expect(screen.getByText('Writing to readonly.txt')).toBeInTheDocument();
  });

  it('shows clear completed button when there are completed tools', () => {
    const mockOnClear = jest.fn();

    render(<ToolActivityPanel tools={mockTools} onClearCompleted={mockOnClear} />);

    const clearButton = screen.getByText('Clear Completed');
    expect(clearButton).toBeInTheDocument();

    fireEvent.click(clearButton);
    expect(mockOnClear).toHaveBeenCalledTimes(1);
  });

  it('does not show clear completed button when no completed tools', () => {
    const toolsWithoutCompleted = new Map([
      [
        'tool-1',
        {
          id: 'tool-1',
          name: 'Edit',
          status: 'executing' as const,
          inputSummary: 'Editing file.ts',
          timestamp: Date.now(),
        },
      ],
    ]);

    render(
      <ToolActivityPanel
        tools={toolsWithoutCompleted}
        onClearCompleted={jest.fn()}
      />
    );

    expect(screen.queryByText('Clear Completed')).not.toBeInTheDocument();
  });

  it('expands tool details when clicked', () => {
    render(<ToolActivityPanel tools={mockTools} onClearCompleted={jest.fn()} />);

    // Initially details are hidden
    expect(screen.queryByText('Input:')).not.toBeInTheDocument();

    // Click to expand
    const editTool = screen.getByText('Edit');
    fireEvent.click(editTool);

    // Details should now be visible
    expect(screen.getByText('Input:')).toBeInTheDocument();
    expect(screen.getByText(/"file": "file.ts"/)).toBeInTheDocument();
  });

  it('collapses tool details when clicked again', () => {
    render(<ToolActivityPanel tools={mockTools} onClearCompleted={jest.fn()} />);

    const editTool = screen.getByText('Edit');

    // Expand
    fireEvent.click(editTool);
    expect(screen.getByText('Input:')).toBeInTheDocument();

    // Collapse
    fireEvent.click(editTool);
    expect(screen.queryByText('Input:')).not.toBeInTheDocument();
  });

  it('displays duration for completed tools', () => {
    render(<ToolActivityPanel tools={mockTools} onClearCompleted={jest.fn()} />);

    expect(screen.getByText('1.2s')).toBeInTheDocument();
  });

  it('displays output summary for completed tools', () => {
    render(<ToolActivityPanel tools={mockTools} onClearCompleted={jest.fn()} />);

    // Expand the completed tool
    const readTool = screen.getByText('Read');
    fireEvent.click(readTool);

    expect(screen.getByText(/File read successfully/)).toBeInTheDocument();
    expect(screen.getByText(/"key": "value"/)).toBeInTheDocument();
  });

  it('shows correct icons for different statuses', () => {
    const { container } = render(
      <ToolActivityPanel tools={mockTools} onClearCompleted={jest.fn()} />
    );

    // Check for icon presence (lucide icons render as SVG)
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThan(0);
  });
});
