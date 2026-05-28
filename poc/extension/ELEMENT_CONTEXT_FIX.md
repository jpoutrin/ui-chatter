# Element Context Fix - Implementation Summary

## Problem
When using the **Pick** button to select an element, the element context was not being sent with messages to the assistant. Console logs showed `element_context: null` instead of the captured element data.

## Root Cause
The message routing from content script → background → sidepanel was failing silently. The background script was using `chrome.runtime.sendMessage()` which is unreliable for reaching the sidepanel when it's not focused.

## Implemented Fixes

### Fix 1: Enhanced Background Message Handling
**File:** `poc/extension/src/background.ts` (lines 390-418)

**Changes:**
- Added comprehensive debug logging to track message flow
- Implemented dual-channel messaging: chrome.storage + runtime messages
- Chrome.storage provides reliable state sharing between background and sidepanel
- Runtime messages still attempted for immediate updates when sidepanel is focused

**Key improvement:** Element context is now stored in chrome.storage.local, ensuring it reaches the sidepanel even when not focused.

### Fix 2: Chrome Storage Listener in Hook
**File:** `poc/extension/src/pages/sidepanel-v2/hooks/useElementSelection.ts` (lines 24-48)

**Changes:**
- Added chrome.storage.onChanged listener alongside existing runtime message listener
- Storage listener provides reliable fallback for element capture
- **Critical fix:** Check for `newValue` existence to prevent double-trigger bug
- Automatically clears storage after reading to prevent stale data
- Both listeners update the same state, ensuring element context is set

**Bug found:** Initial implementation triggered twice (set + clear), causing element to disappear immediately

### Fix 3: Corrected Memoization Dependencies
**File:** `poc/extension/src/pages/sidepanel-v2/components/ChatInterface.tsx` (lines 44-48)

**Changes:**
- Fixed memoization dependencies to match actual CapturedElement structure
- Changed from non-existent properties (`selector`, `html`, `screenshot`)
- To actual properties (`element.cssSelector`, `element.textContent`, `page.url`)

**Impact:** Prevents unnecessary runtime recreation while properly detecting real changes.

## Verification Steps

### 1. Console Logging Check
After the fix, when picking an element, you should see this sequence:

```
[BACKGROUND] Element selected, context: { element: {...}, ancestors: [...], page: {...} }
[BACKGROUND] Element context stored in chrome.storage
[ElementSelection] Element captured via storage: { element: {...}, ancestors: [...], page: {...} }
[useWebSocketRuntime] Element context: { element: {...}, ancestors: [...], page: {...} }
[TAB XXX] [WS OUT] chat Object
  element_context: { element: {...}, ancestors: [...], page: {...} }
```

### 2. Manual Testing Steps

1. **Rebuild Extension:**
   ```bash
   cd poc/extension
   npm run build
   ```

2. **Reload Extension:**
   - Navigate to `chrome://extensions`
   - Find "UI Chatter Extension"
   - Click the reload icon

3. **Test Element Capture:**
   - Open sidepanel on any webpage
   - Click the **Pick** button (cursor icon)
   - Click any element on the page
   - Verify ElementDisplay component shows the captured element

4. **Test Message Sending:**
   - With element still captured, type a message
   - Send the message
   - Check browser console for logs
   - Verify `element_context` is NOT null in WebSocket output

5. **Test Element Persistence:**
   - Pick element → don't send yet
   - Type a message → element should remain visible
   - Send message → element_context should be included

6. **Test Element Clearing:**
   - Pick element
   - Click X on ElementDisplay
   - Send message → element_context should be null (expected)

## Success Criteria

✅ Console shows element context at each step (not null)
✅ ElementDisplay shows captured element after picking
✅ element_context in WebSocket message contains actual element data
✅ Element context persists across typing (not cleared prematurely)
✅ Element context clears when user clicks X (intentional)

## Technical Details

### Message Flow (After Fix)

```
User clicks Pick
    ↓
useElementSelection.toggleClickMode()
    ↓
Content script injected/activated
    ↓
User clicks element on page
    ↓
content.ts captures element → sends 'element_selected' to background
    ↓
background.ts handleElementSelected()
    ├─→ Stores in chrome.storage.local ✅ RELIABLE
    └─→ Attempts chrome.runtime.sendMessage ⚡ FAST (if sidepanel focused)
    ↓
useElementSelection hook
    ├─→ storage.onChanged listener receives update ✅ ALWAYS WORKS
    └─→ runtime.onMessage listener receives update ⚡ WORKS WHEN FOCUSED
    ↓
setElementContext(context) → State updated
    ↓
ElementDisplay shows element
    ↓
User sends message
    ↓
useWebSocketRuntime adapter includes elementContext
    ↓
WebSocket message sent with element_context populated
```

### Why Dual-Channel Messaging?

1. **chrome.storage:** Reliable but slightly slower, works regardless of focus
2. **runtime.sendMessage:** Fast but may fail if sidepanel not focused
3. **Together:** Best of both worlds - immediate update when possible, guaranteed delivery always

## Related Files

- `poc/extension/src/background.ts` - Message routing and storage
- `poc/extension/src/pages/sidepanel-v2/hooks/useElementSelection.ts` - Element capture state
- `poc/extension/src/pages/sidepanel-v2/components/ChatInterface.tsx` - Element context usage
- `poc/extension/src/types.ts` - Type definitions (CapturedElement)

## Build Info

- Extension rebuilt: 2026-02-01
- Build time: ~2.16s
- No errors, warnings about chunk size (expected, not critical)

## Post-Implementation Bug Fix

**Issue:** Element visual feedback (ElementDisplay) was not appearing after picking an element.

**Root Cause:** The storage.onChanged listener was checking only `if (changes.selectedElement)`, which is true both when:
1. Element is SET (newValue = element data)
2. Element is REMOVED (newValue = undefined)

This caused a double-trigger: element stored → displayed → immediately cleared!

**Fix:** Added check for `newValue` existence:
```typescript
if (changes.selectedElement && changes.selectedElement.newValue) {
  // Only process when element is being SET, not when it's being removed
}
```

**Status:** Fixed and rebuilt. Element display now works correctly.
