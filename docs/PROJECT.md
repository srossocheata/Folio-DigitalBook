# Project notes

## Phase 1 — Scope

The reference desktop interface presents a sidebar with notebook categories, a writing desk, paper layouts, formatting tools, search, tags, and backup and export actions. Its calm palette and writing-first layout informed the direction. The new workspace uses a flat page list with tag filtering and independent study fields.

The local original used a single localStorage workspace and index-based selection. The deployed site's source was not established. The original implementation is retained in `legacy/` for reference.

The MVP covers local pages, rich text, search and tags, study sections, IndexedDB, backup and restore, Markdown, printing, and themes. Accounts, synchronization, and collaboration are outside scope.

## Phase 2 — Design

The visual system uses warm off-white surfaces, forest-green accents, restrained borders, and a serif heading face paired with system sans-serif body text. CSS custom properties define light and dark palettes. Spacing uses small repeated increments, with larger gaps between workspace regions. Buttons, inputs, chips, and cards share rounded corners and visible keyboard focus.

~~~text
Desktop / tablet
┌──────────────┬────────────────────────────────────┐
│ Folio        │ Notebook / Workspace    Status ⋯  │
│ Search       ├────────────────────────────────────┤
│ Your notebook│ Writing desk             New page │
│ Page list    │ ┌────────────────────────────────┐ │
│ Tags         │ │ Title, tags, content / study    │ │
│              │ │ Formatting toolbar and editor  │ │
│              │ └────────────────────────────────┘ │
└──────────────┴────────────────────────────────────┘

Mobile
┌──────────────────────────┐
│ Menu       Status  ◐  ⋯  │
│ Writing desk    New page │
│ Title and tags           │
│ Content / Study          │
│ Toolbar                  │
│ Editor                   │
└──────────────────────────┘
~~~

The mobile menu opens a navigation drawer. Desktop and tablet use a persistent sidebar. Study fields remain independent of page content.

## Phases 3–8 — Implementation

Vite serves ES modules and builds the production bundle. UI components own their DOM and emit actions to the application coordinator. The page model uses stable IDs, tag arrays, independent study fields and timestamps. Search is debounced in the sidebar. The editor uses native browser editing commands and keeps the selection when a toolbar control is used.

IndexedDB stores pages and preferences separately. Writes are debounced and serialized. The app reports failed writes and offers retry. Browser editing commands vary across browsers and require cross-browser verification.

## Phase 9 — Backup and export

Backups contain a format identifier, version, export timestamp, and validated pages. Restore asks for confirmation and replaces pages in one IndexedDB transaction. Markdown conversion covers headings, paragraphs, lists, code, links, and checklists. Print styles remove workspace controls and include both page content and study fields.

## Phase 10 — Verification checklist

- [x] Run Node model and service tests.
- [x] Build production and standalone outputs.
- [x] Exercise create, rename, edit, delete, search, tags, and study fields in the available browser.
- [x] Refresh and verify page and study persistence.
- [x] Download and restore a JSON backup.
- [x] Download and inspect a Markdown file.
- [x] Toggle theme and verify its persistence.
- [x] Check desktop, tablet, and mobile document widths and mobile navigation.
- [ ] Inspect print preview and printed output in a desktop browser. The in-app browser timed out when invoking print.
- [ ] Verify every formatting command and keyboard shortcut in Chrome, Edge, and Firefox.
- [ ] Verify actual IndexedDB failure recovery and legacy migration with a populated browser profile.
- [ ] Check larger notebooks and assistive technology on target devices.

The available in-app browser was used for manual checks. The unchecked items require additional browser or device testing.

