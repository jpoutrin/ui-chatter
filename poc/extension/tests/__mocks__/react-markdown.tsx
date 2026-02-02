/**
 * Mock for react-markdown to avoid ESM issues in Jest
 */

import React from 'react';

export default function ReactMarkdown({ children }: { children: string }) {
  return <div data-testid="markdown-content">{children}</div>;
}
