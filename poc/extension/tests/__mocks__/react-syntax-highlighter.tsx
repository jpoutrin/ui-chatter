/**
 * Mock for react-syntax-highlighter to avoid ESM issues in Jest
 */

import React from 'react';

export const Prism = ({ children, language }: { children: string; language?: string }) => (
  <pre data-testid="code-block" data-language={language}>
    <code>{children}</code>
  </pre>
);

export const vscDarkPlus = {};
