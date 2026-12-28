# Folio Digital Notebook

A local-first notebook with four sections, page search, rich-text writing, lined and dot-grid paper, Cornell notes, and light and dark appearance.

## Open the notebook

Open `dist/folio.html` in a modern browser for the standalone edition. It contains the application styles and scripts and needs no installation or internet connection.

For the most consistent browser storage behavior, run the development or preview server below. Browser handling of storage for local files varies.

## Develop and build

Install Node.js 20.19+ or 22.12+ and run:

```sh
npm ci
npm run dev
```

Open the address printed by Vite. To run the tests and produce a production build:

```sh
npm test
npm run build
npm run preview
```

The production site is in `dist/`. The build also creates the self-contained `dist/folio.html`.

## Using your notes

- Select a section and page in the sidebar. Use **New page** to add a page.
- Edit the title, date, tags, and writing area directly. Select text and use the formatting toolbar.
- Choose a paper layout from the toolbar. Cornell cues and summaries are included when converting to standard paper.
- Search with Ctrl+K or Command+K.
- Open the options menu to print the current page, export Markdown, or download and restore a full JSON backup.
- Notes save in browser storage for the current browser and origin. Keep a JSON backup before changing browsers, clearing browsing data, or moving between the standalone file and a hosted version.

## Existing notebook data

The application reads the original project's `spiral_notebook_workspace_v1` storage format when it runs on the same browser origin. To transfer notes between origins, export a JSON backup from the original browser storage using your browser's own tools, then use **Restore backup** in Folio. Restoring replaces the current notebook after confirmation.

## Project structure

- `src/model.js` contains notebook data and layout conversion.
- `src/main.js` handles the editor and navigation.
- `src/style.css` contains responsive and print styles.
- `test/` contains Node model tests.
- `scripts/standalone.mjs` creates the offline HTML edition.
