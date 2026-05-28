/**
 * Tests for ElementDisplay component
 */

import { describe, it, expect, jest } from '@jest/globals';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ElementDisplay } from '../src/pages/sidepanel-v2/components/ElementDisplay';
import type { CapturedElement } from '../src/types';

const mockElement: CapturedElement = {
  element: {
    tagName: 'button',
    id: 'submit-btn',
    classList: ['btn', 'btn-primary'],
    textContent: 'Click me to submit the form',
    attributes: {
      type: 'submit',
      'data-testid': 'submit-button',
    },
    boundingBox: {
      x: 100,
      y: 200,
      width: 120,
      height: 40,
    },
    xpath: '//*[@id="submit-btn"]',
    cssSelector: '#submit-btn',
  },
  ancestors: [
    {
      tagName: 'form',
      id: 'login-form',
      classList: ['form'],
    },
    {
      tagName: 'div',
      id: undefined,
      classList: ['container'],
    },
  ],
  page: {
    url: 'https://example.com/login',
    title: 'Login Page',
  },
};

describe('ElementDisplay', () => {
  it('does not render when element is null', () => {
    const { container } = render(
      <ElementDisplay element={null} onClear={jest.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders element tag with id and classes', () => {
    render(<ElementDisplay element={mockElement} onClear={jest.fn()} />);

    expect(screen.getByText(/<button id="submit-btn" class="btn btn-primary">/)).toBeInTheDocument();
  });

  it('renders element text content (truncated)', () => {
    render(<ElementDisplay element={mockElement} onClear={jest.fn()} />);

    expect(screen.getByText(/"Click me to submit the form"/)).toBeInTheDocument();
  });

  it('truncates long text content', () => {
    const longTextElement: CapturedElement = {
      ...mockElement,
      element: {
        ...mockElement.element,
        textContent: 'a'.repeat(150),
      },
    };

    render(<ElementDisplay element={longTextElement} onClear={jest.fn()} />);

    // Check that it contains truncated text with ellipsis
    expect(screen.getByText(/^"aaa.*\.\.\."/)).toBeInTheDocument();
  });

  it('renders without text content when empty', () => {
    const noTextElement: CapturedElement = {
      ...mockElement,
      element: {
        ...mockElement.element,
        textContent: '',
      },
    };

    const { container } = render(<ElementDisplay element={noTextElement} onClear={jest.fn()} />);

    expect(screen.getByText(/<button id="submit-btn" class="btn btn-primary">/)).toBeInTheDocument();

    // Check that there's no text content div (it should not render when empty)
    const textContentDivs = container.querySelectorAll('.mt-1.text-xs.text-muted-foreground.truncate');
    expect(textContentDivs.length).toBe(0);
  });

  it('renders tag without id', () => {
    const noIdElement: CapturedElement = {
      ...mockElement,
      element: {
        ...mockElement.element,
        id: undefined,
      },
    };

    render(<ElementDisplay element={noIdElement} onClear={jest.fn()} />);

    expect(screen.getByText(/<button class="btn btn-primary">/)).toBeInTheDocument();
  });

  it('renders tag without classes', () => {
    const noClassElement: CapturedElement = {
      ...mockElement,
      element: {
        ...mockElement.element,
        classList: [],
      },
    };

    render(<ElementDisplay element={noClassElement} onClear={jest.fn()} />);

    expect(screen.getByText(/<button id="submit-btn">/)).toBeInTheDocument();
  });

  it('renders tag without id and classes', () => {
    const plainElement: CapturedElement = {
      ...mockElement,
      element: {
        ...mockElement.element,
        id: undefined,
        classList: [],
      },
    };

    render(<ElementDisplay element={plainElement} onClear={jest.fn()} />);

    expect(screen.getByText(/<button>/)).toBeInTheDocument();
  });

  it('calls onClear when clear button is clicked', () => {
    const mockOnClear = jest.fn();
    render(<ElementDisplay element={mockElement} onClear={mockOnClear} />);

    const clearButton = screen.getByTitle('Clear selected element');
    fireEvent.click(clearButton);

    expect(mockOnClear).toHaveBeenCalledTimes(1);
  });

  it('displays "Selected Element" label', () => {
    render(<ElementDisplay element={mockElement} onClear={jest.fn()} />);

    expect(screen.getByText('Selected Element')).toBeInTheDocument();
  });
});
