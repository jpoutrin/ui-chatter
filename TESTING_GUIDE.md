# Chat History Testing Guide

## Prerequisites

1. **Upgrade Node.js**
   ```bash
   # Current: v16.20.2
   # Required: v20.19+ or v22.12+
   # After upgrade:
   npm install
   npm run build:react
   ```

2. **Backend Running**
   ```bash
   cd service
   uv run ui-chatter --port 3456
   ```

3. **Load Extension**
   - Open Chrome
   - Navigate to `chrome://extensions`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `/poc/extension` directory

## Test Scenarios

### 1. Chat History Loading

#### Test 1.1: Load History on Initial Open
1. Have an existing session with messages in backend
2. Open sidepanel
3. **Expected**: Messages from backend appear in chat thread
4. **Check Console**: Look for `[CHAT HISTORY] Successfully loaded history`

#### Test 1.2: Load History on Session Switch
1. Have multiple sessions with different messages
2. Open sidepanel
3. Click session dropdown
4. Select different session
5. **Expected**: Chat clears and loads new session's messages
6. **Check Console**: Look for session switch logs

#### Test 1.3: Load History on Tab Switch
1. Open multiple browser tabs (each with different URLs)
2. Create messages in different tabs
3. Switch between tabs using browser tabs (not sidepanel)
4. **Expected**: Chat updates to show messages for current tab's session
5. **Check Header**: Loading indicator should appear briefly

#### Test 1.4: Empty Session
1. Create new session (Clear Session button)
2. **Expected**: Empty chat thread
3. **Check Console**: `[CHAT HISTORY] No messages to load`

#### Test 1.5: Backend Offline
1. Stop backend service
2. Open sidepanel or switch sessions
3. **Expected**: Error message in header
4. **Check Header**: "Error: Failed to fetch chat history"

#### Test 1.6: Malformed Messages
Backend should handle, but verify:
- Messages with empty content are filtered
- Tool-only messages are filtered
- Both string and array content formats work

### 2. Input History Persistence

#### Test 2.1: Arrow Up Navigation
1. Type and send several messages: "test 1", "test 2", "test 3"
2. Press Arrow Up in composer
3. **Expected**: Shows "test 3" (most recent)
4. Press Arrow Up again
5. **Expected**: Shows "test 2"
6. Press Arrow Up again
7. **Expected**: Shows "test 1" (oldest)
8. Press Arrow Up again
9. **Expected**: Stays on "test 1" (can't go further back)

#### Test 2.2: Arrow Down Navigation
1. Follow Test 2.1 to get to "test 1"
2. Press Arrow Down
3. **Expected**: Shows "test 2"
4. Press Arrow Down
5. **Expected**: Shows "test 3"
6. Press Arrow Down
7. **Expected**: Shows "" (draft - empty)

#### Test 2.3: Draft Preservation
1. Type "unsent draft" but DON'T send
2. Press Arrow Up
3. **Expected**: Shows previous message
4. Press Arrow Down
5. **Expected**: Returns to "unsent draft"

#### Test 2.4: History Persistence Across Reloads
1. Type and send "persistent message"
2. Close and reopen sidepanel
3. Press Arrow Up
4. **Expected**: Shows "persistent message"
5. **Check Console**: `[INPUT HISTORY] Loaded X entries for tab Y`

#### Test 2.5: Per-Tab Isolation
1. In tab A (e.g., google.com), send "message from google"
2. Switch to tab B (e.g., github.com), send "message from github"
3. In tab B, press Arrow Up
4. **Expected**: Shows "message from github" only (not google's message)
5. Switch back to tab A
6. Press Arrow Up
7. **Expected**: Shows "message from google" only

#### Test 2.6: Deduplication
1. Send "duplicate message"
2. Send "duplicate message" again
3. Press Arrow Up
4. **Expected**: Only one entry (not two)

#### Test 2.7: 50-Entry Limit
1. Send 51 different messages
2. Press Arrow Up repeatedly
3. **Expected**: Can navigate through 50 most recent (oldest is dropped)
4. **Check Console**: `[INPUT HISTORY REPO] Saved 50 entries for tab X`

### 3. Fuzzy Search Modal

#### Test 3.1: Open Modal
1. Press Ctrl+R
2. **Expected**: Modal appears with search input focused
3. **Expected**: Shows all history entries (newest first)
4. **Check Console**: `[INPUT HISTORY] Opened search modal`

#### Test 3.2: Fuzzy Search
1. Open modal (Ctrl+R)
2. Have history: "create user account", "update profile", "delete account"
3. Type "acc" in search
4. **Expected**: Shows "create user account" and "delete account" (fuzzy matched)
5. Type "prof"
6. **Expected**: Shows only "update profile"

#### Test 3.3: Keyboard Navigation
1. Open modal with multiple results
2. Press Arrow Down
3. **Expected**: First result highlighted
4. Press Arrow Down again
5. **Expected**: Second result highlighted
6. Press Arrow Up
7. **Expected**: First result highlighted
8. At first result, press Arrow Up
9. **Expected**: Wraps to last result

#### Test 3.4: Select with Enter
1. Open modal
2. Navigate to desired entry with Arrow Up/Down
3. Press Enter
4. **Expected**: Modal closes
5. **Expected**: Composer input contains selected message

#### Test 3.5: Select with Click
1. Open modal
2. Click a result
3. **Expected**: Modal closes
4. **Expected**: Composer input contains selected message

#### Test 3.6: Close with Escape
1. Open modal
2. Press Escape
3. **Expected**: Modal closes
4. **Expected**: Composer input unchanged
5. **Expected**: Focus returns to composer

#### Test 3.7: Close with Overlay Click
1. Open modal
2. Click dark overlay (outside modal)
3. **Expected**: Modal closes

#### Test 3.8: Empty Search
1. Open modal
2. Type search that matches nothing (e.g., "zzzzzzzzz")
3. **Expected**: "No matching history found" message

#### Test 3.9: Timestamp Display
1. Send message just now
2. Open modal (Ctrl+R)
3. **Expected**: Shows "Just now"
4. Wait 2 minutes, open modal again
5. **Expected**: Shows "2 minutes ago"
6. Check older messages
7. **Expected**: Shows "X hours ago", "Yesterday", "X days ago", or date

### 4. Keyboard Shortcuts

#### Test 4.1: Ctrl+R While Typing
1. Start typing a message in composer
2. Press Ctrl+R
3. **Expected**: Modal opens
4. **Expected**: Typing state preserved in composer (returned on close)

#### Test 4.2: Arrow Keys Only at Cursor Boundaries
1. Type "hello world" in composer
2. Move cursor to middle of text (before "world")
3. Press Arrow Up
4. **Expected**: Cursor moves up within text (normal behavior, NOT history)
5. Move cursor to start of text
6. Press Arrow Up
7. **Expected**: History navigation activates

### 5. Integration with Composer

#### Test 5.1: Send Message Adds to History
1. Type "new message"
2. Click Send button
3. Press Arrow Up
4. **Expected**: Shows "new message"

#### Test 5.2: Send with Enter Adds to History
1. Type "enter message"
2. Press Enter
3. Press Arrow Up
4. **Expected**: Shows "enter message"

#### Test 5.3: Multi-line Messages
1. Type "line 1" + Shift+Enter + "line 2"
2. Send
3. Press Arrow Up
4. **Expected**: Shows full multi-line message

#### Test 5.4: Selected History is Sendable
1. Open modal (Ctrl+R)
2. Select a message
3. Click Send
4. **Expected**: Selected message sends successfully

### 6. Error Handling

#### Test 6.1: Backend Timeout
1. Configure slow network or use browser DevTools to throttle
2. Switch sessions
3. **Expected**: Loading indicator shows
4. **Expected**: Eventually shows error or loads slowly

#### Test 6.2: Invalid Session ID
1. Manually trigger session switch to non-existent ID
2. **Expected**: Error message in header
3. **Expected**: Chat thread empty or unchanged

#### Test 6.3: Storage Quota Exceeded
Difficult to test, but code should handle:
- chrome.storage.local.set errors logged
- Falls back to in-memory only

### 7. Edge Cases

#### Test 7.1: Rapid Session Switches
1. Quickly switch between sessions multiple times
2. **Expected**: No duplicate message loading
3. **Expected**: Final state shows correct session's messages
4. **Check Console**: No errors

#### Test 7.2: Very Long Messages
1. Send message with 5000+ characters
2. Press Arrow Up
3. **Expected**: Full message appears
4. **Check**: Composer handles long text
5. Open modal (Ctrl+R)
6. **Expected**: Message truncates with ellipsis or scrolls

#### Test 7.3: Special Characters
1. Send messages with: emoji 😀, code ```js\ntest\n```, markdown **bold**
2. Press Arrow Up
3. **Expected**: Exact text restored (no rendering)
4. Open modal
5. **Expected**: Plain text shown (no markdown rendering in modal)

#### Test 7.4: Click Mode + History
1. Enable click mode (click mouse pointer icon)
2. Press Arrow Up
3. **Expected**: History navigation still works
4. Press Ctrl+R
5. **Expected**: Modal opens (click mode irrelevant)

## Performance Testing

### Test P.1: Large History (50 entries)
1. Create 50 different messages
2. Press Arrow Up repeatedly
3. **Measure**: Time to navigate (should be instant)
4. Open modal (Ctrl+R)
5. **Measure**: Time to render (should be <100ms)
6. Type in search
7. **Measure**: Search response time (should be instant)

### Test P.2: Large Chat History (100+ messages)
1. Have session with 100+ messages in backend
2. Switch to that session
3. **Measure**: Time to load and render
4. **Check**: No UI freeze or lag
5. **Check Console**: Memory usage reasonable

### Test P.3: Rapid Arrow Up/Down
1. Press Arrow Up/Down very quickly (keyboard repeat)
2. **Expected**: Smooth navigation, no skipped entries
3. **Expected**: No lag or freeze

## Console Logs to Monitor

Expected log patterns during testing:

```
[TabConnection] Connecting to tab: 123
[INPUT HISTORY] Loading history for tab: 123
[INPUT HISTORY] Loaded 5 entries for tab 123
[ChatInterface] Tab session changed, loading history: session_abc
[CHAT HISTORY] Fetching messages for session: session_abc
[CHAT HISTORY] Received 10 messages from backend
[MESSAGE UTILS] Skipping empty message: assistant uuid_xyz
[CHAT HISTORY] Prepared 8 valid messages for thread
[CHAT HISTORY] Successfully loaded history into thread
[INPUT HISTORY REPO] Saved 6 entries for tab 123
```

## Common Issues & Solutions

### Issue: Messages not loading
- **Check**: Backend running and accessible at localhost:3456
- **Check**: Session ID is valid
- **Check**: Backend endpoint `/sessions/{id}/messages` returns data
- **Check Console**: Look for fetch errors

### Issue: History not persisting
- **Check**: chrome.storage.local permissions in manifest
- **Check Console**: Look for storage errors
- **Check**: Tab ID is valid (not null)

### Issue: Arrow keys not working
- **Check**: Cursor position (should be at start/end of input)
- **Check**: Input has focus
- **Check**: Not in click mode that blocks input

### Issue: Ctrl+R not opening modal
- **Check**: Not blocked by browser (Ctrl+R is reload shortcut)
- **Workaround**: Use different key combination if needed
- **Check**: Event listener attached

### Issue: Selected history not populating composer
- **Check**: ComposerWrapper has access to runtime
- **Check**: `setText()` called correctly
- **Check Console**: Look for errors in InputHistoryModalWrapper

## Success Criteria

Implementation is successful when:

- ✅ All Test Scenarios pass
- ✅ No console errors during normal operation
- ✅ Performance is acceptable (no noticeable lag)
- ✅ Edge cases handled gracefully
- ✅ User experience matches or improves upon V1

## Test Report Template

```markdown
## Chat History Testing Report

**Date**: [Date]
**Tester**: [Name]
**Environment**:
- Node.js: [version]
- Chrome: [version]
- Backend: [running/offline]

### Test Results

#### Chat History Loading
- [ ] Test 1.1: Load on initial open - PASS/FAIL
- [ ] Test 1.2: Load on session switch - PASS/FAIL
- [ ] Test 1.3: Load on tab switch - PASS/FAIL
- [ ] Test 1.4: Empty session - PASS/FAIL
- [ ] Test 1.5: Backend offline - PASS/FAIL

#### Input History Persistence
- [ ] Test 2.1: Arrow Up navigation - PASS/FAIL
- [ ] Test 2.2: Arrow Down navigation - PASS/FAIL
- [ ] Test 2.3: Draft preservation - PASS/FAIL
- [ ] Test 2.4: Persistence across reloads - PASS/FAIL
- [ ] Test 2.5: Per-tab isolation - PASS/FAIL
- [ ] Test 2.6: Deduplication - PASS/FAIL
- [ ] Test 2.7: 50-entry limit - PASS/FAIL

#### Fuzzy Search Modal
- [ ] Test 3.1: Open modal - PASS/FAIL
- [ ] Test 3.2: Fuzzy search - PASS/FAIL
- [ ] Test 3.3: Keyboard navigation - PASS/FAIL
- [ ] Test 3.4: Select with Enter - PASS/FAIL
- [ ] Test 3.5: Select with click - PASS/FAIL
- [ ] Test 3.6: Close with Escape - PASS/FAIL
- [ ] Test 3.7: Close with overlay click - PASS/FAIL
- [ ] Test 3.8: Empty search - PASS/FAIL
- [ ] Test 3.9: Timestamp display - PASS/FAIL

### Issues Found
[List any issues]

### Notes
[Additional observations]
```
