import React, { useEffect, useState } from 'react';

/**
 * Main App component for UI Chatter React version
 * Phase 1: Hello World to verify React works in Chrome extension context
 */
function App() {
  const [extensionContext, setExtensionContext] = useState<{
    tabId: number | null;
    connected: boolean;
  }>({
    tabId: null,
    connected: false,
  });

  useEffect(() => {
    // Verify Chrome extension APIs are available
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.id) {
          setExtensionContext({
            tabId: tabs[0].id,
            connected: true,
          });
        }
      });
    } else {
      console.error('Chrome extension APIs not available');
    }
  }, []);

  return (
    <div className="flex h-screen flex-col bg-extension-bg text-extension-text">
      {/* Header */}
      <header className="border-b border-extension-border bg-extension-surface px-4 py-3">
        <h1 className="text-lg font-semibold">UI Chatter (React)</h1>
        <p className="text-xs text-extension-text-secondary">Phase 1: Foundation</p>
      </header>

      {/* Main content */}
      <main className="flex flex-1 flex-col items-center justify-center space-y-4 p-8">
        <div className="rounded-lg bg-extension-surface p-6 shadow-lg">
          <h2 className="mb-4 text-xl font-bold text-primary-400">
            ✅ React is Working!
          </h2>

          <div className="space-y-2 text-sm">
            <div className="flex items-center space-x-2">
              <span className="font-medium">Extension Context:</span>
              <span
                className={
                  extensionContext.connected
                    ? 'text-green-400'
                    : 'text-red-400'
                }
              >
                {extensionContext.connected ? 'Connected' : 'Not Connected'}
              </span>
            </div>

            {extensionContext.tabId && (
              <div className="flex items-center space-x-2">
                <span className="font-medium">Active Tab ID:</span>
                <span className="font-mono text-extension-text-secondary">
                  {extensionContext.tabId}
                </span>
              </div>
            )}
          </div>

          <div className="mt-6 rounded border border-extension-border bg-extension-bg p-4">
            <p className="text-xs text-extension-text-secondary">
              <strong>Status:</strong> React is successfully running in Chrome
              extension sidepanel context. Ready to proceed with Phase 2:
              assistant-ui integration.
            </p>
          </div>
        </div>

        {/* Test button to verify click handlers work */}
        <button
          onClick={() => {
            alert('React event handlers work!');
          }}
          className="rounded bg-primary-600 px-4 py-2 text-white transition-colors hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          Test Click Handler
        </button>
      </main>

      {/* Footer */}
      <footer className="border-t border-extension-border bg-extension-surface px-4 py-2 text-center text-xs text-extension-text-secondary">
        UI Chatter v2 - React Migration in Progress
      </footer>
    </div>
  );
}

export default App;
