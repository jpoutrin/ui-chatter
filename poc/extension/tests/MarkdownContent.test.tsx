/**
 * Tests for MarkdownContent component
 */

import { describe, it, expect } from '@jest/globals';
import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MarkdownContent } from '../src/pages/sidepanel-v2/components/MarkdownContent';

describe('MarkdownContent', () => {
  it('renders plain text', () => {
    const { container } = render(<MarkdownContent content="Hello world" />);
    expect(container.textContent).toBe('Hello world');
  });

  it('renders inline code', () => {
    const { container } = render(
      <MarkdownContent content="Use `console.log()` for debugging" />
    );
    const code = container.querySelector('code');
    expect(code).toBeInTheDocument();
    expect(code?.textContent).toBe('console.log()');
    expect(code?.className).toContain('bg-gray-900');
  });

  it('renders headings', () => {
    const { container } = render(
      <MarkdownContent content="# Heading 1\n## Heading 2\n### Heading 3" />
    );
    expect(container.querySelector('h1')).toBeInTheDocument();
    expect(container.querySelector('h2')).toBeInTheDocument();
    expect(container.querySelector('h3')).toBeInTheDocument();
  });

  it('renders lists', () => {
    const content = `- Item 1\n- Item 2\n- Item 3`;
    const { container } = render(<MarkdownContent content={content} />);
    const ul = container.querySelector('ul');
    expect(ul).toBeInTheDocument();
    expect(ul?.querySelectorAll('li')).toHaveLength(3);
  });

  it('renders numbered lists', () => {
    const content = `1. First\n2. Second\n3. Third`;
    const { container } = render(<MarkdownContent content={content} />);
    const ol = container.querySelector('ol');
    expect(ol).toBeInTheDocument();
    expect(ol?.querySelectorAll('li')).toHaveLength(3);
  });

  it('renders links with target blank', () => {
    const content = '[Click here](https://example.com)';
    const { container } = render(<MarkdownContent content={content} />);
    const link = container.querySelector('a');
    expect(link).toBeInTheDocument();
    expect(link?.getAttribute('href')).toBe('https://example.com');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('renders blockquotes', () => {
    const content = '> This is a quote';
    const { container } = render(<MarkdownContent content={content} />);
    const blockquote = container.querySelector('blockquote');
    expect(blockquote).toBeInTheDocument();
    expect(blockquote?.className).toContain('border-l-4');
  });

  it('renders tables', () => {
    const content = `| Header 1 | Header 2 |\n|----------|----------|\n| Cell 1   | Cell 2   |`;
    const { container } = render(<MarkdownContent content={content} />);
    const table = container.querySelector('table');
    expect(table).toBeInTheDocument();
    expect(table?.querySelector('thead')).toBeInTheDocument();
    expect(table?.querySelector('tbody')).toBeInTheDocument();
  });

  it('renders strong and emphasis', () => {
    const content = '**Bold text** and *italic text*';
    const { container } = render(<MarkdownContent content={content} />);
    expect(container.querySelector('strong')).toBeInTheDocument();
    expect(container.querySelector('em')).toBeInTheDocument();
  });

  it('renders horizontal rule', () => {
    const content = 'Text above\n\n---\n\nText below';
    const { container } = render(<MarkdownContent content={content} />);
    const hr = container.querySelector('hr');
    expect(hr).toBeInTheDocument();
  });

  it('preserves paragraph spacing', () => {
    const content = 'First paragraph\n\nSecond paragraph';
    const { container } = render(<MarkdownContent content={content} />);
    const paragraphs = container.querySelectorAll('p');
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]?.className).toContain('mb-2');
  });

  it('handles complex markdown with multiple elements', () => {
    const content = `
# Main Title

This is a paragraph with **bold** and *italic* text.

## Code Example

Here's some inline \`code\` and a list:

- Item 1
- Item 2

> Important note

[Link](https://example.com)
    `;
    const { container } = render(<MarkdownContent content={content} />);
    expect(container.querySelector('h1')).toBeInTheDocument();
    expect(container.querySelector('h2')).toBeInTheDocument();
    expect(container.querySelector('strong')).toBeInTheDocument();
    expect(container.querySelector('em')).toBeInTheDocument();
    expect(container.querySelector('code')).toBeInTheDocument();
    expect(container.querySelector('ul')).toBeInTheDocument();
    expect(container.querySelector('blockquote')).toBeInTheDocument();
    expect(container.querySelector('a')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <MarkdownContent content="Test" className="custom-class" />
    );
    const markdownDiv = container.querySelector('.markdown-content');
    expect(markdownDiv?.className).toContain('custom-class');
  });
});
