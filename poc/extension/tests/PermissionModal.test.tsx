/**
 * Tests for PermissionModal component
 */

import { describe, it, expect, jest } from '@jest/globals';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PermissionModal } from '../src/pages/sidepanel-v2/components/PermissionModal';
import type { PermissionRequest } from '../src/pages/sidepanel-v2/hooks/usePermissionRequest';

const mockToolRequest: PermissionRequest = {
  type: 'tool',
  toolName: 'Edit',
  inputData: { file: 'test.ts', content: 'new content' },
  timeoutSeconds: 60,
};

const mockPlanRequest: PermissionRequest = {
  type: 'plan',
  toolName: 'ExitPlanMode',
  plan: '# Implementation Plan\n\n1. Create component\n2. Write tests',
  timeoutSeconds: 300,
};

const mockQuestionRequest: PermissionRequest = {
  type: 'question',
  questions: [
    {
      question: 'Which library should we use?',
      header: 'Library Selection',
      options: [
        { label: 'React', description: 'A JavaScript library for building UIs' },
        { label: 'Vue', description: 'The Progressive JavaScript Framework' },
      ],
      multiSelect: false,
    },
  ],
  timeoutSeconds: 60,
};

describe('PermissionModal', () => {
  it('does not render when request is null', () => {
    const { container } = render(
      <PermissionModal
        request={null}
        countdown={0}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders tool permission request', () => {
    render(
      <PermissionModal
        request={mockToolRequest}
        countdown={60}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
      />
    );

    expect(screen.getByText('Permission Required')).toBeInTheDocument();
    expect(screen.getByText(/Tool:/)).toBeInTheDocument();
    expect(screen.getByText('Edit')).toBeInTheDocument();
    expect(screen.getByText('Auto-deny in 60s')).toBeInTheDocument();
  });

  it('renders plan approval request', () => {
    render(
      <PermissionModal
        request={mockPlanRequest}
        countdown={300}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
      />
    );

    expect(screen.getByText('Plan Approval Required')).toBeInTheDocument();
    expect(screen.getByText('Approve Plan')).toBeInTheDocument();
    expect(screen.getByText('Auto-deny in 300s')).toBeInTheDocument();
  });

  it('renders user question request', () => {
    render(
      <PermissionModal
        request={mockQuestionRequest}
        countdown={60}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
      />
    );

    expect(screen.getByText('Input Required')).toBeInTheDocument();
    expect(screen.getByText('Which library should we use?')).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('Vue')).toBeInTheDocument();
  });

  it('calls onApprove when approve button is clicked', () => {
    const mockOnApprove = jest.fn();

    render(
      <PermissionModal
        request={mockToolRequest}
        countdown={60}
        onApprove={mockOnApprove}
        onDeny={jest.fn()}
      />
    );

    const approveButton = screen.getByText('Approve');
    fireEvent.click(approveButton);

    expect(mockOnApprove).toHaveBeenCalledTimes(1);
  });

  it('calls onDeny when deny button is clicked', () => {
    const mockOnDeny = jest.fn();

    render(
      <PermissionModal
        request={mockToolRequest}
        countdown={60}
        onApprove={jest.fn()}
        onDeny={mockOnDeny}
      />
    );

    const denyButton = screen.getByText('Deny');
    fireEvent.click(denyButton);

    expect(mockOnDeny).toHaveBeenCalledTimes(1);
  });

  it('calls onDeny when backdrop is clicked', () => {
    const mockOnDeny = jest.fn();

    const { container } = render(
      <PermissionModal
        request={mockToolRequest}
        countdown={60}
        onApprove={jest.fn()}
        onDeny={mockOnDeny}
      />
    );

    const backdrop = container.querySelector('.fixed.inset-0.z-40');
    if (backdrop) {
      fireEvent.click(backdrop);
    }

    expect(mockOnDeny).toHaveBeenCalledTimes(1);
  });

  it('displays countdown timer', () => {
    render(
      <PermissionModal
        request={mockToolRequest}
        countdown={45}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
      />
    );

    expect(screen.getByText('Auto-deny in 45s')).toBeInTheDocument();
  });

  it('handles question answer submission', () => {
    const mockOnApprove = jest.fn();

    render(
      <PermissionModal
        request={mockQuestionRequest}
        countdown={60}
        onApprove={mockOnApprove}
        onDeny={jest.fn()}
      />
    );

    // Select React option
    const reactRadio = screen.getByDisplayValue('React');
    fireEvent.click(reactRadio);

    // Click submit
    const submitButton = screen.getByText('Submit');
    fireEvent.click(submitButton);

    expect(mockOnApprove).toHaveBeenCalledWith({ q0: 'React' });
  });

  it('displays tool input data as JSON', () => {
    render(
      <PermissionModal
        request={mockToolRequest}
        countdown={60}
        onApprove={jest.fn()}
        onDeny={jest.fn()}
      />
    );

    expect(screen.getByText('Tool Input:')).toBeInTheDocument();
    expect(screen.getByText(/"file": "test.ts"/)).toBeInTheDocument();
  });
});
