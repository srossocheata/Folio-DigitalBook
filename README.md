# Folio — Digital Notebook

A responsive, local-first notebook built with HTML, CSS, Vanilla JavaScript ES modules, Vite, and IndexedDB. No frontend framework or runtime package is required.

## Run locally

Install Node.js 20.19+ or 22.12+ and open PowerShell in this directory.

~~~powershell
npm ci
npm run dev
~~~

Open the URL Vite prints. Use the same browser and URL each time to access the same local notebook. For a production build:

~~~powershell
npm test
npm run build
npm run preview
~~~

The production site is in `dist/`. The build also produces `dist/folio.html` for a standalone edition. Browser storage behavior for local files varies, so the hosted preview is recommended for dependable persistence. Different origins and browsers have separate notebooks.

## Using Folio

- Create a page with **New page** or the sidebar plus button. Edit its title directly.
- Write in **Page content**. Select text and use the formatting toolbar. Native keyboard shortcuts such as Ctrl+B and Ctrl+Z work while editing.
- Open **Study sections** for independent Cues & Questions, Notes, and Summary fields. The same toolbar applies to the focused field.
- Add a tag with Enter or a comma. Select a tag in the sidebar to filter, or use the × on a page tag to remove it.
- Search titles and content in the sidebar. Ctrl+K or Command+K focuses search.
- The status indicator shows saving, saved, and failed writes. Use **Retry save** after a failure or download a backup.
- Use **Notebook options** to download a JSON backup, restore one, export the current page as Markdown, or print it.
- Restore and deletion require confirmation. Restoring replaces the current notebook. Download a backup first if you need to retain it.
- Toggle the theme with the appearance button. On a narrow screen, open the navigation drawer with the menu button.

## Architecture

~~~text
src/
  main.js                 Application coordination and save queue
  components/             Sidebar, page list, toolbar, editor, study sections, icons
  state/notebook.js       Page creation, updates and tag normalization
  services/               IndexedDB, backup, search and Markdown export
  styles/                 Theme tokens, layout, components and responsive rules
  utils/                  Shared helpers and data validation
test/                     Current model and service tests
legacy/                   Previous implementation and its model tests
scripts/standalone.mjs    Standalone build output
~~~

Each page has a stable ID, title, rich-text content, tag array, independent study sections, paper style field, and ISO creation and modification timestamps. IndexedDB database `folio-notebook` version 1 has a `pages` store keyed by ID and a `settings` store. Page writes are debounced and serialized. Replacement uses a single transaction after backup validation and confirmation.

On first launch, the app checks for the previous `spiral_notebook_workspace_v1` localStorage value on the same origin. It converts section names to tags and copies Cornell fields into study sections. The old value remains in place. Legacy dates do not distinguish creation from modification, so migrated timestamps reflect migration time. If migration cannot read the old data, the app reports the problem and leaves it intact.

## Verification

`npm test` runs Node tests for page creation, tags, search, backup validation and round trips, legacy conversion, sorting, and the archived model. `npm run build` verifies the production bundle and standalone output.

Manual browser checks used the available in-app browser against the development server. Page creation, editing, bold, tags, search, study-section restoration after refresh, deletion confirmation, backup download and restore, Markdown download, and theme persistence were exercised. Desktop, tablet, and mobile widths were checked for document overflow, and the mobile drawer was opened and closed. Print invocation timed out in the browser tool, so print preview output remains unverified. Chrome, Edge, and Firefox each still need independent testing. Other toolbar commands and real storage failure recovery also need browser checks.

See [Project notes](docs/PROJECT.md) for the design, decisions and remaining verification checklist.

