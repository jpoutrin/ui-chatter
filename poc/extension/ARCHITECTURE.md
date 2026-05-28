# UI Chatter Extension Architecture

## Current Architecture (Phase 1)

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     Chrome Extension                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌───────────────────────────────────────────────────────┐      │
│  │              Background Service Worker                 │      │
│  │  (background.ts)                                       │      │
│  │                                                         │      │
│  │  • WebSocket connections per tab                       │      │
│  │  • Message routing                                     │      │
│  │  • ✨ Feature flag: use_react_ui ✨                   │      │
│  │  • Dynamic sidepanel path switching                    │      │
│  └───────────────────────────────────────────────────────┘      │
│                          │                                        │
│                          │ chrome.runtime messages               │
│                          │                                        │
│          ┌───────────────┴───────────────┐                      │
│          │                               │                        │
│          ▼                               ▼                        │
│  ┌──────────────────┐         ┌──────────────────┐              │
│  │  Vanilla Sidepanel│         │  React Sidepanel │              │
│  │  (sidepanel.html) │         │  (v2/index.html) │              │
│  │                   │         │                   │              │
│  │  Default, Stable  │         │  Beta, Phase 1   │              │
│  │  ~81KB            │         │  ~153KB          │              │
│  └──────────────────┘         └──────────────────┘              │
│           ▲                             ▲                         │
│           │                             │                         │
│           │ Selected by feature flag    │                         │
│           │                             │                         │
│  ┌────────┴─────────────────────────────┴──────────┐            │
│  │          chrome.storage.local                    │            │
│  │                                                   │            │
│  │  { use_react_ui: false | true }                 │            │
│  └──────────────────────────────────────────────────┘            │
│                          ▲                                        │
│                          │ User toggle                            │
│                          │                                        │
│  ┌─────────────────────────────────────────────────┐            │
│  │             Settings Page                        │            │
│  │             (settings.html)                      │            │
│  │                                                   │            │
│  │  [ ] Use React UI (Beta) ← User checkbox        │            │
│  └─────────────────────────────────────────────────┘            │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Vanilla UI Architecture (Current Production)

```
sidepanel.html (Main Entry)
     │
     ├── libs/marked.min.js         (Markdown rendering)
     ├── libs/prism.min.js          (Syntax highlighting)
     ├── libs/dompurify.min.js      (XSS protection)
     │
     └── dist/sidepanel.js (1,800 lines)
           │
           ├── SidePanelManager        (Main controller)
           ├── MessageRenderer         (Chat display)
           ├── PermissionModeController (Plan/Fast/Balanced)
           ├── InputHistory           (Ctrl+R search)
           └── Autocomplete           (Slash commands)
                │
                └── chrome.runtime → background.ts → WebSocket
```

**Characteristics**:
- ✅ Stable, battle-tested
- ✅ Lightweight (~81KB)
- ✅ No build dependencies at runtime
- ⚠️ Hard to maintain (manual DOM manipulation)
- ⚠️ No component reusability

---

## React UI Architecture (Phase 1 - Foundation Only)

```
src/pages/sidepanel-v2/index.html
     │
     ├── index.tsx (React entry)
     │     │
     │     └── App.tsx (Main component)
     │           │
     │           ├── Header
     │           ├── Main (Hello World demo)
     │           └── Footer
     │
     ├── index.css (Tailwind imports)
     │     │
     │     └── Tailwind CSS v4 (7KB processed)
     │
     └── Built with Vite → dist/pages/sidepanel-v2/
           │
           ├── sidepanel-v2.js (145KB, includes React)
           └── assets/sidepanel-v2-*.css (7KB)
```

**Phase 1 Status**:
- ✅ React renders successfully
- ✅ Chrome APIs accessible
- ✅ Event handlers work
- ✅ Tailwind CSS applies
- ❌ No chat functionality yet
- ❌ No WebSocket connection yet
- ❌ No assistant-ui integration yet

---

## Build Pipeline

### Vanilla Build (Existing)

```
src/*.ts
   │
   └── tsc (TypeScript Compiler)
         │
         └── dist/*.js
               │
               └── Loaded by HTML <script type="module">
```

### React Build (New)

```
src/pages/sidepanel-v2/**/*.tsx
   │
   ├── Vite
   │   ├── TypeScript compilation
   │   ├── React JSX transformation
   │   ├── Tailwind CSS processing
   │   ├── Bundle optimization
   │   └── Tree shaking
   │
   └── dist/pages/sidepanel-v2/
         │
         ├── sidepanel-v2.js (Single bundle with React)
         └── assets/*.css (Processed Tailwind)
```

**Commands**:
```bash
npm run build        # Build both vanilla + React
npm run build:react  # Build React only
npm run dev:react    # Dev server with HMR
```

---

## Feature Flag Flow

### Initialization (Extension Startup)

```
Background Service Worker Starts
    │
    ├── Load storage: chrome.storage.local.get(['use_react_ui'])
    │
    ├── Decision:
    │   ├── use_react_ui === true  → path = 'dist/src/pages/sidepanel-v2/index.html'
    │   └── use_react_ui === false → path = 'sidepanel.html' (default)
    │
    └── chrome.sidePanel.setOptions({ path })
```

### Runtime Toggle (User Changes Setting)

```
User opens Settings Page
    │
    └── Toggle "Use React UI" checkbox
          │
          ├── Save to storage: chrome.storage.local.set({ use_react_ui: boolean })
          │
          └── Storage change event fires
                │
                └── background.ts listener
                      │
                      ├── Detect 'use_react_ui' changed
                      │
                      └── Call setupSidepanelPath()
                            │
                            └── chrome.sidePanel.setOptions({ path: newPath })
```

### Sidepanel Open Flow

```
User clicks extension icon
    │
    └── chrome.action.onClicked listener
          │
          ├── Ensure sidepanel path is set (setupSidepanelPath())
          │
          └── chrome.sidePanel.open({ windowId })
                │
                ├── If use_react_ui === false:
                │   └── Load sidepanel.html (Vanilla)
                │
                └── If use_react_ui === true:
                    └── Load dist/src/pages/sidepanel-v2/index.html (React)
```

---

## Directory Structure (Phase 1)

```
poc/extension/
├── manifest.json                        # Extension manifest
├── package.json                         # Dependencies
├── tsconfig.json                        # TypeScript config
├── vite.config.ts                       # ✨ NEW: Vite build config
├── tailwind.config.js                   # ✨ NEW: Tailwind theme
├── postcss.config.js                    # ✨ NEW: PostCSS config
│
├── src/
│   ├── background.ts                    # ✨ MODIFIED: Added feature flag
│   ├── content.ts                       # Unchanged
│   ├── settings.ts                      # ✨ MODIFIED: Added React toggle
│   ├── sidepanel.ts                     # Unchanged (vanilla)
│   ├── types.ts                         # Unchanged
│   │
│   └── pages/
│       └── sidepanel-v2/                # ✨ NEW: React version
│           ├── index.html               # React mount point
│           ├── index.tsx                # React entry
│           ├── index.css                # Global styles
│           ├── App.tsx                  # Main component
│           ├── components/              # (Empty - Phase 2+)
│           ├── hooks/                   # (Empty - Phase 2+)
│           └── runtime/                 # (Empty - Phase 2+)
│
├── dist/                                # Build output
│   ├── background.js                    # Compiled from src/
│   ├── content.js
│   ├── sidepanel.js
│   ├── settings.js
│   │
│   ├── src/pages/sidepanel-v2/
│   │   └── index.html                   # ✨ NEW: React HTML
│   │
│   └── pages/sidepanel-v2/
│       ├── sidepanel-v2.js              # ✨ NEW: React bundle
│       ├── sidepanel-v2.js.map
│       └── assets/
│           └── sidepanel-v2-*.css       # ✨ NEW: Tailwind output
│
├── sidepanel.html                       # Vanilla UI (unchanged)
├── settings.html                        # ✨ MODIFIED: Added React toggle
│
└── docs/
    ├── REACT_MIGRATION_PHASE1.md        # ✨ NEW: Phase 1 report
    ├── TESTING_GUIDE.md                 # ✨ NEW: Testing instructions
    ├── PHASE1_SUMMARY.md                # ✨ NEW: Executive summary
    ├── ARCHITECTURE.md                  # ✨ NEW: This file
    └── CHANGELOG.md                     # ✨ NEW: Version history
```

---

## Message Flow (Current - Vanilla & React Phase 1)

### Vanilla UI Message Flow

```
User types in chat
    │
    └── sidepanel.js (SidePanelManager)
          │
          └── chrome.runtime.sendMessage({ type: 'send_chat', ... })
                │
                └── background.ts (Message handler)
                      │
                      └── WebSocket.send(JSON.stringify(message))
                            │
                            └── WebSocket Server (ui-chatter service)
                                  │
                                  └── Streaming responses
                                        │
                                        └── WebSocket.onmessage
                                              │
                                              └── chrome.runtime.sendMessage (broadcast)
                                                    │
                                                    └── sidepanel.js (Message listener)
                                                          │
                                                          └── Render message in UI
```

### React UI Message Flow (Phase 2 - Not Implemented Yet)

```
User types in Composer component
    │
    └── assistant-ui Thread component
          │
          └── WebSocketRuntime adapter
                │
                └── chrome.runtime.sendMessage({ type: 'send_chat', ... })
                      │
                      └── [Same flow as vanilla after this point]
                            │
                            └── Response arrives
                                  │
                                  └── WebSocketRuntime yields chunks
                                        │
                                        └── assistant-ui renders streaming message
```

---

## Phase Roadmap

### Phase 1: Foundation ✅ COMPLETE

**Status**: Implemented
**Goal**: Prove React works in extension context

**Deliverables**:
- ✅ Vite build pipeline
- ✅ React application scaffold
- ✅ Feature flag system
- ✅ Hello World component
- ✅ Tailwind CSS integration

**Architecture Impact**:
- Added parallel React build pipeline
- No changes to vanilla UI
- Feature flag for safe rollback

---

### Phase 2: assistant-ui Integration (Next)

**Status**: Ready to start
**Goal**: Get basic chat working

**Planned Architecture**:
```
App.tsx
  │
  ├── AssistantRuntimeProvider
  │     │
  │     └── WebSocketRuntime
  │           │
  │           ├── Connect to background.ts
  │           ├── Listen for server messages
  │           └── Yield chunks to assistant-ui
  │
  └── Thread (assistant-ui component)
        │
        ├── Messages (streaming)
        ├── Composer (input)
        └── Markdown + Syntax highlighting
```

**Key Files to Create**:
- `src/pages/sidepanel-v2/runtime/WebSocketRuntime.ts`
- `src/pages/sidepanel-v2/components/ChatInterface.tsx`

---

### Phase 3: Custom Features

**Planned Components**:
```
components/
  ├── SessionSelector.tsx          (SDK session management)
  ├── ElementDisplay.tsx            (Selected element preview)
  ├── PermissionModal.tsx           (Tool approval)
  ├── ToolActivityPanel.tsx         (Tool execution status)
  ├── ThinkingIndicator.tsx         (Extended thinking)
  └── PermissionModeSelector.tsx    (Plan/Fast/Balanced)
```

**Hooks**:
```
hooks/
  ├── useTabConnection.ts           (Per-tab WebSocket)
  ├── useInputHistory.ts            (Ctrl+R search)
  ├── usePermissionMode.ts          (Mode management)
  └── useElementSelection.ts        (Content script bridge)
```

---

### Phase 4: Enhanced Features

**Additional Components**:
- Input history modal
- Autocomplete dropdown
- Accessibility improvements
- Error boundaries
- Loading states

---

### Phase 5: Migration & Rollout

**Steps**:
1. Gradual rollout (10% → 50% → 100%)
2. Monitoring and bug fixes
3. Remove vanilla UI after stability confirmed
4. Cleanup unused code

---

## Technology Stack

### Current Stack (Phase 1)

| Layer | Technology | Version |
|-------|-----------|---------|
| **UI Framework** | React | 18.3.1 |
| **Build Tool** | Vite | 7.3.1 |
| **Styling** | Tailwind CSS | 4.1.5 |
| **Language** | TypeScript | 5.3.3 |
| **Component Library** | Radix UI | Various |
| **Icons** | Lucide React | 0.469.0 |
| **Markdown** | React Markdown | 9.0.1 |

### Planned Stack (Phase 2+)

| Feature | Technology | Status |
|---------|-----------|--------|
| **Chat Interface** | assistant-ui | 0.12.3 (installed) |
| **Syntax Highlighting** | Prism.js | Phase 2 |
| **State Management** | React Context | Phase 2 |
| **Form Handling** | Radix UI + React Hook Form | Phase 3 |
| **Testing** | Jest + RTL | Phase 4 |

---

## Performance Targets

| Metric | Target | Current (Phase 1) |
|--------|--------|------------------|
| **Initial Load** | <200ms | ~50ms ✅ |
| **Bundle Size (gzip)** | <100KB | 49.5KB ✅ |
| **Memory Usage** | <50MB | ~30MB ✅ |
| **Build Time** | <5s | ~1s ✅ |
| **Hot Reload** | <500ms | ~100ms ✅ |

---

## Security Considerations

### Current Implementation

✅ **Safe**:
- Feature flag stored in chrome.storage.local (sandboxed)
- React render uses ReactDOM (XSS protection)
- Tailwind CSS (no inline styles)
- TypeScript (type safety)

⚠️ **To Address in Phase 2+**:
- DOMPurify for markdown rendering
- Content Security Policy compliance
- Input sanitization for user messages
- WebSocket message validation

---

## Compatibility

### Browser Support
- ✅ Chrome 88+ (Manifest V3)
- ✅ Edge 88+ (Chromium-based)
- ⚠️ Firefox (requires manifest.json modifications)
- ❌ Safari (no Manifest V3 support)

### React DevTools
- ✅ Works in development mode
- ✅ Works in production with source maps

### TypeScript
- ✅ Strict mode compatible
- ✅ All types resolved correctly

---

## Summary

**Phase 1 Architecture Achievement**:
- ✅ Parallel vanilla + React implementations
- ✅ Feature flag for safe switching
- ✅ Zero breaking changes to production code
- ✅ Modern build pipeline with Vite
- ✅ Ready for Phase 2 implementation

**Next Architecture Evolution**:
- Phase 2: Add assistant-ui runtime adapter
- Phase 3: Custom UI Chatter components
- Phase 4: Polish and accessibility
- Phase 5: Production rollout and cleanup
