# Troubleshooting Guide - React UI Feature Flag

## Common Issues and Solutions

### Issue: "Can't save Use React UI (Beta)" setting

**Symptoms:**
- Checkbox doesn't stay checked after saving
- No success message appears
- Console shows errors

**Root Cause:**
The extension needs to be reloaded after code changes to dist/.

**Solution:**
1. Rebuild the extension:
   ```bash
   npm run build
   ```

2. Reload the extension in Chrome:
   - Go to `chrome://extensions/`
   - Find "UI Chatter"
   - Click the reload icon (circular arrow)

3. Try saving the setting again:
   - Right-click extension icon → Options
   - Check "Use React UI (Beta)"
   - Click "Save Settings"
   - You should see "Settings saved successfully!"

**Prevention:**
Always rebuild and reload extension after making changes to source code.

---

### Issue: `dist/background.js:563 (anonymous function)` Error

**Symptoms:**
- Console error at line 563 in background.js
- Sidepanel fails to open
- Error in catch block of icon click handler

**Root Cause:**
This error occurs when `chrome.sidePanel.setOptions()` or `chrome.sidePanel.open()` fails.

**Possible Causes:**
1. **Build files missing**: React build files not in dist/
2. **Wrong path**: Sidepanel HTML file doesn't exist at specified path
3. **Permission issues**: Chrome doesn't have permission to load file
4. **Service worker not updated**: Old service worker still running

**Solutions:**

#### 1. Verify Build Files Exist
```bash
# Check if React build exists
ls -la dist/src/pages/sidepanel-v2/index.html
ls -la dist/pages/sidepanel-v2/sidepanel-v2.js

# Check if vanilla UI exists
ls -la sidepanel.html
```

**Expected output:**
- `dist/src/pages/sidepanel-v2/index.html` (1.09 KB)
- `dist/pages/sidepanel-v2/sidepanel-v2.js` (145 KB)
- `sidepanel.html` (28 KB)

If files are missing, rebuild:
```bash
npm run build
```

#### 2. Check Feature Flag Value
Open Chrome DevTools console and run:
```javascript
chrome.storage.local.get(['use_react_ui'], (result) => {
  console.log('use_react_ui:', result.use_react_ui);
});
```

**Expected:** `use_react_ui: false` or `use_react_ui: true`

If undefined or unexpected, reset:
```javascript
chrome.storage.local.set({ use_react_ui: false }, () => {
  console.log('Reset to vanilla UI');
});
```

#### 3. Reload Service Worker
1. Go to `chrome://extensions/`
2. Click "service worker" link under UI Chatter
3. In DevTools console, look for errors
4. Click the reload icon on the extension card
5. Try opening sidepanel again

#### 4. Check Background Script Logs
1. Go to `chrome://extensions/`
2. Click "service worker" link under UI Chatter
3. Look for log messages:
   ```
   [SIDEPANEL] Using: React version (path: dist/src/pages/sidepanel-v2/index.html)
   ```
   or
   ```
   [SIDEPANEL] Using: Vanilla version (path: sidepanel.html)
   ```

If you see an error, note the exact path being used and verify the file exists.

---

### Issue: Sidepanel Shows Blank Screen

**Symptoms:**
- Sidepanel opens but shows nothing
- White or gray empty screen
- No errors in console

**For Vanilla UI:**

1. Check if sidepanel.html loads:
   - Open Chrome DevTools (F12) while sidepanel is open
   - Look for errors in Console tab
   - Check Network tab for failed resource loads

2. Verify WebSocket connection:
   - Backend service should be running on `ws://localhost:3456/ws`
   - Start backend: `uv run ui-chatter`

3. Check dist/ files compiled correctly:
   ```bash
   ls -la dist/*.js
   ```

**For React UI:**

1. Open React DevTools (if installed)
   - Check if React components are rendering
   - Look for component tree

2. Check console for React errors:
   - Right-click sidepanel → Inspect
   - Console tab should show React initialization
   - Look for "React is Working!" in UI

3. Verify Vite build completed:
   ```bash
   ls -la dist/pages/sidepanel-v2/
   ```

4. Check if CSS loaded:
   - DevTools → Network tab
   - Look for sidepanel-v2-*.css (should be 200 OK)

---

### Issue: Settings Page Not Loading

**Symptoms:**
- Options page shows blank screen
- Can't see checkbox for React UI

**Solutions:**

1. Check if settings.html exists:
   ```bash
   ls -la settings.html
   ```

2. Check if settings.js compiled:
   ```bash
   ls -la dist/settings.js
   ```

3. If missing, rebuild:
   ```bash
   npm run build
   ```

4. Reload extension:
   - `chrome://extensions/` → Reload button

5. Try opening settings again:
   - Right-click extension icon → Options

---

### Issue: React UI Toggle Doesn't Work

**Symptoms:**
- Checkbox saves but sidepanel doesn't change
- Still showing vanilla UI after checking React UI
- Or vice versa

**Solutions:**

1. **Close and reopen sidepanel** (REQUIRED):
   - Click X button to close sidepanel
   - Click extension icon to reopen
   - Sidepanel doesn't auto-refresh on settings change

2. Check storage change listener:
   - Open service worker console (`chrome://extensions/` → "service worker")
   - Toggle setting
   - Should see: `[SIDEPANEL] Feature flag changed, updating path...`

3. Verify path was updated:
   - Service worker console should show:
     ```
     [SIDEPANEL] Using: React version (path: ...)
     ```

4. If still not working, reload entire extension:
   - `chrome://extensions/` → Reload button
   - Try toggle again

---

### Issue: Tests Failing

**Symptoms:**
- `npm run test` shows errors
- Test assertions fail

**Solutions:**

1. Install dependencies:
   ```bash
   npm install
   ```

2. Clear Jest cache:
   ```bash
   npx jest --clearCache
   ```

3. Run specific test file:
   ```bash
   npm run test -- tests/settings-react-toggle.test.ts
   npm run test -- tests/background-feature-flag.test.ts
   ```

4. Check Node.js version:
   ```bash
   node --version
   ```
   Required: Node.js >= 18

---

### Issue: Build Errors

**Symptoms:**
- `npm run build` fails
- TypeScript or Vite errors

**Common Errors:**

#### "Option 'allowImportingTsExtensions' can only be used when..."
**Solution:** Use tsconfig.node.json for TypeScript compilation:
```bash
npm run build
```

This should use `tsc -p tsconfig.node.json` automatically.

#### "Cannot find module '@assistant-ui/react'"
**Solution:** Install dependencies:
```bash
npm install
```

#### "Vite build failed"
**Solution:** Check if React files are valid:
```bash
npm run type-check
```

Fix any TypeScript errors shown.

---

## Debugging Tips

### 1. Check All Consoles

There are 3 separate console contexts:

1. **Service Worker Console**:
   - `chrome://extensions/` → "service worker" link
   - Shows background.js logs
   - Feature flag changes
   - WebSocket connection status

2. **Sidepanel Console**:
   - Right-click in sidepanel → Inspect
   - Shows UI rendering logs
   - React errors (if using React UI)
   - Message handling

3. **Settings Page Console**:
   - Right-click in options page → Inspect
   - Shows settings save/load logs

### 2. Enable Verbose Logging

Add this to service worker console:
```javascript
chrome.storage.local.get(null, (all) => {
  console.log('All storage:', all);
});
```

### 3. Clear Extension Data

If all else fails, clear extension storage:
```javascript
chrome.storage.local.clear(() => {
  console.log('Storage cleared');
  location.reload();
});
```

Then reload extension and reconfigure.

---

## Diagnostic Checklist

Run through this checklist when troubleshooting:

- [ ] Extension is built: `npm run build` completes without errors
- [ ] Extension is loaded in Chrome: visible in `chrome://extensions/`
- [ ] Extension is enabled: toggle is ON
- [ ] Service worker is running: "service worker" link shows "active"
- [ ] Backend is running: `uv run ui-chatter` (for chat functionality)
- [ ] Build files exist:
  - [ ] `dist/background.js`
  - [ ] `dist/settings.js`
  - [ ] `dist/sidepanel.js` (vanilla)
  - [ ] `dist/src/pages/sidepanel-v2/index.html` (React)
  - [ ] `dist/pages/sidepanel-v2/sidepanel-v2.js` (React)
- [ ] HTML files exist:
  - [ ] `sidepanel.html` (vanilla)
  - [ ] `settings.html`
- [ ] Tests pass: `npm run test`

---

## Getting Help

If you're still having issues:

1. **Check logs** in all three consoles (service worker, sidepanel, settings)

2. **Copy error messages** exactly as shown

3. **Note what you were doing** when the error occurred

4. **Check if vanilla UI works** (uncheck React UI toggle)

5. **Try clean rebuild**:
   ```bash
   rm -rf dist/ node_modules/
   npm install
   npm run build
   ```

6. **Verify Chrome version**:
   - Chrome 88+ required
   - Check: `chrome://version/`

---

## Quick Reset to Working State

If everything is broken, reset to known working state:

```bash
# 1. Clean everything
rm -rf dist/ node_modules/

# 2. Reinstall
npm install

# 3. Rebuild
npm run build

# 4. In Chrome:
#    - chrome://extensions/
#    - Remove UI Chatter extension
#    - Load unpacked again from poc/extension/

# 5. In extension:
#    - Right-click icon → Options
#    - Uncheck "Use React UI" (use vanilla UI)
#    - Save Settings

# 6. Test vanilla UI works
#    - Start backend: uv run ui-chatter
#    - Click extension icon
#    - Sidepanel should open with vanilla UI
```

---

## Successful Setup Indicators

You know setup is working correctly when:

✅ **Build**:
- `npm run build` completes in ~1 second
- No errors shown
- dist/ folder populated with files

✅ **Extension Load**:
- Extension appears in `chrome://extensions/`
- No errors shown on extension card
- Service worker shows "(Service Worker) active"

✅ **Vanilla UI** (default):
- Click icon → Sidepanel opens
- Dark theme with chat interface
- Can type messages (backend required)

✅ **React UI** (beta):
- Options → Check React UI → Save
- Close and reopen sidepanel
- Shows "UI Chatter (React)" header
- "React is Working!" message visible
- Tab ID displayed

✅ **Feature Flag Toggle**:
- Can switch between vanilla/React
- Settings persist across browser restarts
- No errors in service worker console

---

## Known Limitations

Phase 1 has these intentional limitations:

- React UI is "Hello World" only (no chat functionality yet)
- Sidepanel must be manually closed/reopened after toggle
- No hot reload in extension context (full rebuild required)
- Bundle size is larger for React version (~150KB vs ~81KB)

These are expected and will be improved in future phases.
