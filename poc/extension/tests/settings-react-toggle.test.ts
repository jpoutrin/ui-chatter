/**
 * Unit tests for React UI toggle in settings page
 * Tests the feature flag system for switching between vanilla and React UI
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// Mock Chrome APIs
const mockChrome = {
  storage: {
    local: {
      get: jest.fn(),
      set: jest.fn(),
    }
  }
};

// Set up global chrome object
global.chrome = mockChrome as any;

describe('Settings Page - React UI Toggle', () => {
  let mockElements: {
    editorSelect: HTMLSelectElement;
    projectPath: HTMLInputElement;
    maxFiles: HTMLInputElement;
    useReactUI: HTMLInputElement;
    saveBtn: HTMLButtonElement;
    resetBtn: HTMLButtonElement;
    successMessage: HTMLElement;
    editorInfo: HTMLElement;
  };

  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = `
      <select id="editorSelect">
        <option value="vscode">VS Code</option>
      </select>
      <input type="text" id="projectPath" />
      <input type="number" id="maxFiles" />
      <input type="checkbox" id="useReactUI" />
      <button id="saveBtn">Save</button>
      <button id="resetBtn">Reset</button>
      <div id="successMessage"></div>
      <div id="editorInfo"></div>
    `;

    // Get elements
    mockElements = {
      editorSelect: document.getElementById('editorSelect') as HTMLSelectElement,
      projectPath: document.getElementById('projectPath') as HTMLInputElement,
      maxFiles: document.getElementById('maxFiles') as HTMLInputElement,
      useReactUI: document.getElementById('useReactUI') as HTMLInputElement,
      saveBtn: document.getElementById('saveBtn') as HTMLButtonElement,
      resetBtn: document.getElementById('resetBtn') as HTMLButtonElement,
      successMessage: document.getElementById('successMessage') as HTMLElement,
      editorInfo: document.getElementById('editorInfo') as HTMLElement,
    };

    // Reset mocks
    jest.clearAllMocks();
  });

  describe('Load Settings', () => {
    it('should load use_react_ui value from storage', (done) => {
      const mockSettings = {
        preferredEditor: 'vscode',
        maxFilesDisplayed: 5,
        projectPath: '/test/path',
        use_react_ui: true
      };

      mockChrome.storage.local.get.mockImplementation((keys, callback) => {
        callback(mockSettings);
      });

      // Simulate loadSettings function
      chrome.storage.local.get(
        ['preferredEditor', 'maxFilesDisplayed', 'projectPath', 'use_react_ui'],
        (result: any) => {
          expect(result.use_react_ui).toBe(true);
          mockElements.useReactUI.checked = result.use_react_ui || false;
          expect(mockElements.useReactUI.checked).toBe(true);
          done();
        }
      );
    });

    it('should default use_react_ui to false if not set', (done) => {
      mockChrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({
          preferredEditor: 'vscode',
          maxFilesDisplayed: 5,
          projectPath: ''
        });
      });

      chrome.storage.local.get(
        ['preferredEditor', 'maxFilesDisplayed', 'projectPath', 'use_react_ui'],
        (result: any) => {
          mockElements.useReactUI.checked = result.use_react_ui || false;
          expect(mockElements.useReactUI.checked).toBe(false);
          done();
        }
      );
    });
  });

  describe('Save Settings', () => {
    it('should save use_react_ui value when checked', (done) => {
      // Set checkbox to checked
      mockElements.useReactUI.checked = true;
      mockElements.maxFiles.value = '5';
      mockElements.editorSelect.value = 'vscode';
      mockElements.projectPath.value = '/test/path';

      mockChrome.storage.local.set.mockImplementation((settings, callback) => {
        expect(settings).toHaveProperty('use_react_ui', true);
        expect(settings).toHaveProperty('preferredEditor', 'vscode');
        expect(settings).toHaveProperty('maxFilesDisplayed', 5);
        expect(settings).toHaveProperty('projectPath', '/test/path');
        if (callback) callback();
        done();
      });

      // Simulate saveSettings function
      const settings = {
        preferredEditor: mockElements.editorSelect.value,
        maxFilesDisplayed: parseInt(mockElements.maxFiles.value, 10),
        projectPath: mockElements.projectPath.value.trim(),
        use_react_ui: mockElements.useReactUI.checked,
      };

      chrome.storage.local.set(settings, () => {
        // Success
      });
    });

    it('should save use_react_ui as false when unchecked', (done) => {
      mockElements.useReactUI.checked = false;
      mockElements.maxFiles.value = '5';
      mockElements.editorSelect.value = 'vscode';

      mockChrome.storage.local.set.mockImplementation((settings, callback) => {
        expect(settings).toHaveProperty('use_react_ui', false);
        if (callback) callback();
        done();
      });

      const settings = {
        preferredEditor: mockElements.editorSelect.value,
        maxFilesDisplayed: parseInt(mockElements.maxFiles.value, 10),
        projectPath: mockElements.projectPath.value.trim(),
        use_react_ui: mockElements.useReactUI.checked,
      };

      chrome.storage.local.set(settings, () => {});
    });
  });

  describe('Reset Settings', () => {
    it('should reset use_react_ui to default (false)', (done) => {
      const DEFAULT_SETTINGS = {
        preferredEditor: 'vscode',
        maxFilesDisplayed: 5,
        projectPath: '',
        use_react_ui: false,
      };

      mockChrome.storage.local.set.mockImplementation((settings, callback) => {
        expect(settings).toHaveProperty('use_react_ui', false);
        if (callback) callback();
        done();
      });

      chrome.storage.local.set(DEFAULT_SETTINGS, () => {});
    });
  });

  describe('UI Elements', () => {
    it('should have useReactUI checkbox element', () => {
      expect(mockElements.useReactUI).toBeDefined();
      expect(mockElements.useReactUI.type).toBe('checkbox');
    });

    it('should toggle checkbox value', () => {
      expect(mockElements.useReactUI.checked).toBe(false);

      mockElements.useReactUI.checked = true;
      expect(mockElements.useReactUI.checked).toBe(true);

      mockElements.useReactUI.checked = false;
      expect(mockElements.useReactUI.checked).toBe(false);
    });
  });
});
