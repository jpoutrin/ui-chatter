# Changelog

## [Unreleased] - Phase 1: React Migration Foundation

### Added
- **React Infrastructure**: Complete Vite + React build system
  - `vite.config.ts` - Multi-page build configuration
  - `tailwind.config.js` - Tailwind CSS v4 theme
  - `postcss.config.js` - PostCSS configuration

- **React Application Scaffold**:
  - `src/pages/sidepanel-v2/index.html` - React mount point
  - `src/pages/sidepanel-v2/index.tsx` - Application entry
  - `src/pages/sidepanel-v2/index.css` - Global styles
  - `src/pages/sidepanel-v2/App.tsx` - Hello World component
  - Directory structure for components, hooks, and runtime adapters

- **Feature Flag System**:
  - Background script dynamic sidepanel path switching
  - Settings page toggle for React UI
  - Storage change listeners for real-time updates
  - Beta warning messaging for users

- **Dependencies**:
  - React 18.3.1 and React DOM
  - assistant-ui 0.12.3 (ready for Phase 2)
  - Radix UI components (Dialog, Dropdown, Select, Tooltip)
  - Lucide React icons
  - React Markdown with GFM support

- **Documentation**:
  - `REACT_MIGRATION_PHASE1.md` - Phase 1 technical report
  - `TESTING_GUIDE.md` - User testing instructions
  - `PHASE1_SUMMARY.md` - Executive summary
  - `CHANGELOG.md` - This file

### Changed
- **package.json**:
  - Added React dependencies
  - Added build:react script
  - Added dev:react script for development

- **tsconfig.json**:
  - Enabled React JSX support
  - Added path aliases (@components, @hooks, @runtime)
  - Updated module resolution for bundler
  - Added Vite client types

- **src/background.ts**:
  - Added `setupSidepanelPath()` function
  - Added feature flag logic (lines 614-642)
  - Added storage change listener for live updates

- **src/settings.ts**:
  - Added `use_react_ui` to Settings interface
  - Added checkbox handling for React UI toggle
  - Updated load/save functions

- **settings.html**:
  - Added "UI Version (Experimental)" section
  - Added React UI toggle checkbox
  - Added beta warning messaging

### Technical Details

**Build Output**:
- React bundle: 145 KB (46.77 KB gzipped)
- CSS: 7.12 KB (1.68 KB gzipped)
- Build time: ~1 second

**Verification Status**:
- ✅ React renders in Chrome extension context
- ✅ Feature flag system works
- ✅ TypeScript compiles without errors
- ✅ No breaking changes to vanilla UI
- ✅ Chrome extension APIs accessible in React

**What's Not Included** (Phase 2+):
- Chat functionality
- WebSocket integration
- assistant-ui components
- Message rendering
- Element selection
- Permission modals

### Migration Progress

- [x] Phase 1: Foundation (COMPLETE)
- [ ] Phase 2: assistant-ui Integration
- [ ] Phase 3: Custom Features
- [ ] Phase 4: Enhanced Features & Polish
- [ ] Phase 5: Migration & Rollout

---

## [0.1.0] - Current Vanilla Version

### Existing Features (Unchanged)
- Per-tab WebSocket connections
- Element selection from webpage
- Permission system (Plan/Fast/Balanced modes)
- Tool activity panel
- Session management
- Input history with Ctrl+R search
- Autocomplete for slash commands
- Markdown and syntax highlighting
- Thinking indicator
- File links to IDE

All vanilla features remain fully functional and are still the default.
