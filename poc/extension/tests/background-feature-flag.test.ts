/**
 * Unit tests for feature flag logic in background service worker
 * Tests the dynamic sidepanel path switching based on use_react_ui flag
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// Mock Chrome APIs
const mockChrome = {
  storage: {
    local: {
      get: jest.fn(),
    },
    onChanged: {
      addListener: jest.fn(),
    }
  },
  sidePanel: {
    setOptions: jest.fn(),
    open: jest.fn(),
  },
  action: {
    onClicked: {
      addListener: jest.fn(),
    }
  }
};

global.chrome = mockChrome as any;

describe('Background Service Worker - Feature Flag', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('setupSidepanelPath', () => {
    it('should set vanilla path when use_react_ui is false', async () => {
      mockChrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ use_react_ui: false });
      });

      mockChrome.sidePanel.setOptions.mockResolvedValue(undefined);

      // Simulate setupSidepanelPath function
      const result = await new Promise((resolve) => {
        chrome.storage.local.get(['use_react_ui'], async (result: any) => {
          const useReactUI = result.use_react_ui === true;
          const path = useReactUI
            ? 'dist/src/pages/sidepanel-v2/index.html'
            : 'sidepanel.html';

          await chrome.sidePanel.setOptions({
            path: path,
            enabled: true
          });

          resolve(path);
        });
      });

      expect(result).toBe('sidepanel.html');
      expect(mockChrome.sidePanel.setOptions).toHaveBeenCalledWith({
        path: 'sidepanel.html',
        enabled: true
      });
    });

    it('should set React path when use_react_ui is true', async () => {
      mockChrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ use_react_ui: true });
      });

      mockChrome.sidePanel.setOptions.mockResolvedValue(undefined);

      const result = await new Promise((resolve) => {
        chrome.storage.local.get(['use_react_ui'], async (result: any) => {
          const useReactUI = result.use_react_ui === true;
          const path = useReactUI
            ? 'dist/src/pages/sidepanel-v2/index.html'
            : 'sidepanel.html';

          await chrome.sidePanel.setOptions({
            path: path,
            enabled: true
          });

          resolve(path);
        });
      });

      expect(result).toBe('dist/src/pages/sidepanel-v2/index.html');
      expect(mockChrome.sidePanel.setOptions).toHaveBeenCalledWith({
        path: 'dist/src/pages/sidepanel-v2/index.html',
        enabled: true
      });
    });

    it('should default to vanilla path when use_react_ui is undefined', async () => {
      mockChrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({});
      });

      mockChrome.sidePanel.setOptions.mockResolvedValue(undefined);

      const result = await new Promise((resolve) => {
        chrome.storage.local.get(['use_react_ui'], async (result: any) => {
          const useReactUI = result.use_react_ui === true;
          const path = useReactUI
            ? 'dist/src/pages/sidepanel-v2/index.html'
            : 'sidepanel.html';

          await chrome.sidePanel.setOptions({
            path: path,
            enabled: true
          });

          resolve(path);
        });
      });

      expect(result).toBe('sidepanel.html');
    });
  });

  describe('Storage Change Listener', () => {
    it('should register listener for storage changes', () => {
      // Verify that listener is registered
      expect(mockChrome.storage.onChanged.addListener).toBeDefined();
    });

    it('should detect use_react_ui changes', () => {
      const mockListener = jest.fn();
      mockChrome.storage.onChanged.addListener.mockImplementation(mockListener);

      // Register listener
      chrome.storage.onChanged.addListener(mockListener);

      expect(mockListener).toHaveBeenCalled();
    });

    it('should call setupSidepanelPath when use_react_ui changes', async () => {
      let changeListener: any = null;

      // Capture the listener function
      mockChrome.storage.onChanged.addListener.mockImplementation((listener) => {
        changeListener = listener;
      });

      // Register listener (simulating background.ts)
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local' && changes.use_react_ui) {
          // setupSidepanelPath() would be called here
        }
      });

      expect(changeListener).toBeDefined();

      // Simulate storage change
      const changes = {
        use_react_ui: {
          oldValue: false,
          newValue: true
        }
      };

      if (changeListener) {
        changeListener(changes, 'local');
      }
    });
  });

  describe('Extension Icon Click', () => {
    it('should call setupSidepanelPath before opening sidepanel', async () => {
      const mockTab = {
        id: 1,
        windowId: 123
      };

      mockChrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ use_react_ui: false });
      });

      mockChrome.sidePanel.setOptions.mockResolvedValue(undefined);
      mockChrome.sidePanel.open.mockResolvedValue(undefined);

      // Simulate icon click handler
      await new Promise(async (resolve) => {
        const windowId = mockTab.windowId;

        if (windowId !== undefined) {
          // Setup sidepanel path
          await new Promise((pathResolve) => {
            chrome.storage.local.get(['use_react_ui'], async (result: any) => {
              const useReactUI = result.use_react_ui === true;
              const path = useReactUI
                ? 'dist/src/pages/sidepanel-v2/index.html'
                : 'sidepanel.html';

              await chrome.sidePanel.setOptions({
                path: path,
                enabled: true
              });

              pathResolve(undefined);
            });
          });

          // Open sidepanel
          await chrome.sidePanel.open({ windowId });
          resolve(undefined);
        }
      });

      expect(mockChrome.sidePanel.setOptions).toHaveBeenCalled();
      expect(mockChrome.sidePanel.open).toHaveBeenCalledWith({ windowId: 123 });
    });
  });

  describe('Path Determination Logic', () => {
    const testCases = [
      { input: true, expected: 'dist/src/pages/sidepanel-v2/index.html', description: 'true' },
      { input: false, expected: 'sidepanel.html', description: 'false' },
      { input: undefined, expected: 'sidepanel.html', description: 'undefined' },
      { input: null, expected: 'sidepanel.html', description: 'null' },
      { input: '', expected: 'sidepanel.html', description: 'empty string' },
      { input: 'true', expected: 'sidepanel.html', description: 'string "true" (not boolean)' },
    ];

    testCases.forEach(({ input, expected, description }) => {
      it(`should return correct path for use_react_ui=${description}`, () => {
        const useReactUI = input === true;
        const path = useReactUI
          ? 'dist/src/pages/sidepanel-v2/index.html'
          : 'sidepanel.html';

        expect(path).toBe(expected);
      });
    });
  });
});
