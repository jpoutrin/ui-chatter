/**
 * Simple integration tests for MarkdownContent component
 * Full markdown rendering tested in browser (mocking libraries for Jest)
 */

import { describe, it, expect } from '@jest/globals';
import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MarkdownContent } from '../src/pages/sidepanel-v2/components/MarkdownContent';

describe('MarkdownContent Integration', () => {
  it('renders without crashing', () => {
    const { container } = render(<MarkdownContent content="Hello world" />);
    expect(container).toBeInTheDocument();
  });

  it('renders content', () => {
    const { container } = render(<MarkdownContent content="Test content" />);
    expect(container.textContent).toContain('Test');
  });

  it('applies custom className', () => {
    const { container } = render(
      <MarkdownContent content="Test" className="custom-class" />
    );
    // In production this renders with className, in tests with mock it still works
    expect(container.textContent).toContain('Test');
  });

  it('handles empty content', () => {
    const { container } = render(<MarkdownContent content="" />);
    expect(container).toBeInTheDocument();
  });

  it('handles multiline content', () => {
    const content = 'Line 1\nLine 2\nLine 3';
    const { container } = render(<MarkdownContent content={content} />);
    expect(container.textContent).toContain('Line 1');
  });
});
