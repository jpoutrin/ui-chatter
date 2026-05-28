# UI Chatter React Migration - Testing Guide

## Quick Start Testing

### Prerequisites
- Chrome browser
- Extension already built (`npm run build`)

### Step-by-Step Testing

#### 1. Load Extension in Chrome

```bash
# Make sure everything is built
builtin npm run build
```

Then in Chrome:
1. Navigate to `chrome://extensions/`
2. Toggle "Developer mode" (top right) to ON
3. Click "Load unpacked"
4. Navigate to and select: `/Users/jeremiepoutrin/projects/github/jpoutrin/ui-chatter/poc/extension/`
5. The "UI Chatter" extension should now appear in your extensions list
6. Pin it to your toolbar for easy access

#### 2. Test Default Vanilla UI

1. Click the UI Chatter extension icon in toolbar
2. The sidepanel opens on the right side
3. You should see the current stable vanilla interface
4. This confirms the default behavior is working

#### 3. Switch to React UI (Beta)

1. Right-click the UI Chatter extension icon
2. Select "Options" from the context menu
3. Or navigate to `chrome://extensions/` → UI Chatter → "Extension options"

In the settings page:
1. Scroll to the section "UI Version (Experimental)"
2. Check the checkbox: ☑️ "Use React UI (Beta)"
3. Read the beta warning (confirms you understand it's experimental)
4. Click "Save Settings" button
5. You should see "Settings saved successfully!" message

#### 4. Reload Sidepanel with React UI

**Important**: The sidepanel needs to be closed and reopened for changes to take effect.

1. Close the current sidepanel (click the X button)
2. Click the UI Chatter extension icon again
3. The sidepanel should now show the React interface

#### 5. Verify React UI is Working

You should see:
- **Header**: "UI Chatter (React)" with dark background
- **Subtitle**: "Phase 1: Foundation"
- **Main content**:
  - ✅ "React is Working!" heading with checkmark
  - **Extension Context**: Shows "Connected" in green
  - **Active Tab ID**: Shows the tab ID number
  - Status box with white background
- **Test button**: "Test Click Handler" button
- **Footer**: "UI Chatter v2 - React Migration in Progress"

#### 6. Test Interactivity

1. Click the "Test Click Handler" button
2. You should see a browser alert: "React event handlers work!"
3. This confirms React event system is functioning

#### 7. Switch Back to Vanilla UI

To return to the stable vanilla version:
1. Open extension options again (right-click icon → Options)
2. Uncheck "Use React UI (Beta)"
3. Click "Save Settings"
4. Close and reopen the sidepanel
5. You're back to the vanilla interface

---

## What You're Testing

### Phase 1 Verification
This is Phase 1 of the React migration. You're verifying:

✅ **Build System**: Vite successfully builds React app
✅ **React Context**: React renders inside Chrome extension sidepanel
✅ **Chrome APIs**: Extension APIs are accessible in React
✅ **Feature Flag**: Can toggle between vanilla/React without breaking anything
✅ **Styling**: Tailwind CSS loads and applies correctly
✅ **Event Handlers**: React onClick and other handlers work
✅ **Safe Rollback**: Can always switch back to vanilla UI

### What's NOT in Phase 1
⚠️ Phase 1 is just the foundation. These features are NOT yet implemented:
- ❌ No chat functionality (just Hello World)
- ❌ No WebSocket connection
- ❌ No assistant-ui integration
- ❌ No message rendering
- ❌ No element selection
- ❌ No permission modals

These will come in Phase 2+.

---

## Troubleshooting

### Extension doesn't load
**Solution**:
- Check for errors in `chrome://extensions/`
- Click "Errors" button if shown
- Reload the extension
- Try rebuilding: `npm run build`

### Sidepanel shows blank/white screen
**Solution**:
- Open Chrome DevTools (F12) while sidepanel is open
- Check Console tab for errors
- Verify files exist:
  - Vanilla: `sidepanel.html` should exist
  - React: `dist/src/pages/sidepanel-v2/index.html` should exist

### React UI toggle doesn't work
**Solution**:
1. Open browser console on the settings page (F12)
2. Click Save Settings and watch for errors
3. Check if storage is being saved:
   ```javascript
   chrome.storage.local.get(['use_react_ui'], (result) => {
     console.log('use_react_ui:', result.use_react_ui);
   });
   ```
4. Try clearing storage and trying again

### Sidepanel doesn't change after toggle
**Solution**:
- You MUST close the sidepanel (X button) and reopen it
- The sidepanel doesn't auto-reload on settings change
- Alternatively, reload the entire extension in `chrome://extensions/`

### React UI shows errors in console
**Solution**:
- This is expected in Phase 1 if WebSocket connection fails
- As long as the "Hello World" UI renders, Phase 1 is working
- Error messages about WebSocket/backend are expected and will be fixed in Phase 2

---

## Console Debugging

### Check which version is loaded
In the browser console (when sidepanel is open):
```javascript
// Vanilla UI will have this
if (typeof SidePanelManager !== 'undefined') {
  console.log('Running vanilla UI');
}

// React UI will have this
if (document.getElementById('root')?.innerHTML.includes('React')) {
  console.log('Running React UI');
}
```

### Check storage value
```javascript
chrome.storage.local.get(['use_react_ui'], (result) => {
  console.log('Feature flag:', result.use_react_ui ? 'React' : 'Vanilla');
});
```

### Check loaded HTML path
In background service worker console:
1. Go to `chrome://extensions/`
2. Click "service worker" link under UI Chatter
3. Console opens
4. Look for log: `[SIDEPANEL] Using: React version (path: ...)` or `Vanilla version`

---

## Expected Behavior Summary

| Action | Expected Result |
|--------|----------------|
| Install extension | Loads successfully, icon appears in toolbar |
| Click icon (default) | Vanilla UI opens in sidepanel |
| Toggle React UI ON | Settings save message appears |
| Reopen sidepanel | React "Hello World" UI appears |
| Click test button | Alert shows "React event handlers work!" |
| Toggle React UI OFF | Settings save message appears |
| Reopen sidepanel | Vanilla UI appears again |

---

## Success Criteria

Phase 1 is successful if:
1. ✅ Extension loads without errors
2. ✅ Vanilla UI works (default)
3. ✅ Can toggle to React UI via settings
4. ✅ React UI renders "Hello World" interface
5. ✅ React UI shows tab connection status
6. ✅ Test button triggers alert
7. ✅ Can toggle back to vanilla UI
8. ✅ No breaking changes to existing functionality

---

## Next Steps After Testing

Once Phase 1 testing is complete and verified:
1. Report any bugs or issues found
2. Confirm feature flag system works as expected
3. Ready to proceed to **Phase 2: assistant-ui Integration**

Phase 2 will add:
- WebSocket runtime adapter
- Basic chat interface with Thread component
- Message streaming
- Markdown rendering
- Syntax highlighting
