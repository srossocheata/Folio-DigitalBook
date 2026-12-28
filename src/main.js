import './styles/main.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/responsive.css';
import { $, debounce, element, downloadFile, readableDate } from './utils/helpers.js';
import { createPage, touchPage, normalizeTags, sortPages } from './state/notebook.js';
import { openNotebook, loadPages, savePage, deletePage, replacePages, getSetting, setSetting, importInitialPages } from './services/storage.js';
import { makeBackup, parseBackup, migrateLegacy } from './services/backup.js';
import { pageMarkdown } from './services/export.js';
import { createSidebar } from './components/Sidebar.js';
import { createToolbar } from './components/Toolbar.js';
import { createEditor } from './components/Editor.js';
import { createStudySections } from './components/StudySections.js';
import { icon, iconButton } from './components/icons.js';
import { validatePages } from './utils/validators.js';

const app = $('#app');
app.innerHTML = `
  <div class="app-shell">
    <div class="nav-scrim" hidden></div>
    <div class="main-column">
      <header class="topbar">
        <div class="top-location"><span class="mobile-nav"></span><span class="location-icon"></span><span>Notebook</span><span class="crumb-separator">/</span><strong>Workspace</strong></div>
        <div class="top-actions">
          <span class="save-status" role="status"><span class="status-dot"></span><span class="status-text">Opening notebook…</span></span>
          <button class="retry-save" hidden>Retry save</button>
          <span class="theme-control"></span>
          <div class="options-wrap">
            <button class="options-toggle icon-button" aria-label="Notebook options" aria-expanded="false"></button>
            <div class="options-menu" hidden>
              <button data-action="backup">Download backup</button>
              <button data-action="restore">Restore backup</button>
              <span class="menu-divider"></span>
              <button data-action="markdown">Export Markdown</button>
              <button data-action="print">Print page</button>
            </div>
            <input class="restore-file" type="file" accept=".json,application/json" hidden>
          </div>
        </div>
      </header>
      <main class="workspace">
        <div class="workspace-heading">
          <div><div class="eyebrow">Notebook workspace</div><h1>Writing desk</h1><p>Write, organize, and study your ideas.</p></div>
          <button class="primary-button new-page"><span class="plus-icon"></span> New page</button>
        </div>
        <article class="document-card">
          <div class="print-heading"><h2></h2><p></p></div>
          <div class="document-meta"><span class="document-label"><span class="document-icon"></span> Notebook page</span><span class="modified"></span></div>
          <input class="title-input" aria-label="Page title" placeholder="Untitled page">
          <div class="tag-editor"><span class="tag-label">Tags</span><div class="page-tags"></div><input class="tag-input" aria-label="Add a tag" placeholder="Add tag…"></div>
          <div class="section-tabs" role="tablist" aria-label="Page sections">
            <button id="content-tab" role="tab" aria-controls="content-panel" aria-selected="true" data-tab="content">Page content</button>
            <button id="study-tab" role="tab" aria-controls="study-panel" aria-selected="false" tabindex="-1" data-tab="study">Study sections</button>
          </div>
          <div class="toolbar-slot"></div>
          <div id="content-panel" class="content-panel" role="tabpanel" aria-labelledby="content-tab"></div>
          <div id="study-panel" class="study-slot" role="tabpanel" aria-labelledby="study-tab" hidden></div>
          <footer class="document-footer"><span class="word-count"></span><button class="delete-page">Delete page</button></footer>
        </article>
        <section class="empty-workspace" hidden>
          <div class="eyebrow">Your notebook</div>
          <h2>Start a new page</h2>
          <p>Your notebook is empty. Create a page to begin writing.</p>
          <button class="primary-button new-page">New page</button>
        </section>
        <div class="workspace-foot">Folio <span>·</span> Stored on this device</div>
      </main>
    </div>
  </div>
  <dialog class="confirm-dialog"><form method="dialog"><h2></h2><p></p><div class="dialog-actions"><button value="cancel">Cancel</button><button class="danger-button" value="confirm">Confirm</button></div></form></dialog>
  <div class="toast" role="status" hidden></div>
`;

const shell = $('.app-shell');
const main = $('.main-column');
let db, pages = [], activeId = '', activeEditor, tab = 'content';
let pending = new Map(), writeChain = Promise.resolve(), failed = false, toastTimer;
const current = () => pages.find(page => page.id === activeId);
function notify(message) {
  const toast = $('.toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}
function status(message, state = '') {
  $('.status-text').textContent = message;
  $('.save-status').dataset.state = state;
  $('.retry-save').hidden = state !== 'error' || !failed;
}
function closeNav() {
  const wasOpen = shell.classList.contains('nav-open');
  shell.classList.remove('nav-open');
  $('.nav-scrim').hidden = true;
  main.inert = false;
  syncNavigation();
  if (wasOpen && mobileNavigation.matches) $('.mobile-nav button').focus();
}
function openNav() {
  if (!mobileNavigation.matches) return;
  shell.classList.add('nav-open');
  $('.nav-scrim').hidden = false;
  syncNavigation();
  sidebar.search.focus();
}
$('.nav-scrim').onclick = closeNav;
$('.mobile-nav').append(iconButton('menu', 'Open navigation', openNav));
$('.location-icon').append(icon('grid'));
$('.plus-icon').append(icon('plus'));
$('.document-icon').append(icon('page'));
$('.options-toggle').append(icon('more'));
const themeButton = iconButton('moon', 'Switch theme', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  applyTheme(dark ? 'dark' : 'light');
  if (db) setSetting(db, 'theme', dark ? 'dark' : 'light').catch(() => notify('Could not save appearance.'));
});
$('.theme-control').append(themeButton);
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  const dark = theme === 'dark';
  themeButton.replaceChildren(icon(dark ? 'sun' : 'moon'));
  themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
}
applyTheme('light');

function queueChange(changes) {
  const page = current();
  if (!page) return;
  const updated = touchPage(page, changes);
  pages = pages.map(item => item.id === activeId ? updated : item);
  pending.set(updated.id, updated);
  failed = false;
  status('Saving…', 'saving');
  scheduleFlush();
  if ('title' in changes || 'tags' in changes) updateSidebar();
  updateMeta();
}
function flush() {
  if (!db || !pending.size) return writeChain;
  const batch = [...pending.values()];
  pending.clear();
  writeChain = writeChain.catch(() => {}).then(async () => {
    try {
      for (const page of batch) await savePage(db, page);
      if (!pending.size) status('Saved locally', 'saved');
      failed = false;
    } catch (error) {
      for (const page of batch) if (!pending.has(page.id) && pages.some(p => p.id === page.id && p.updatedAt === page.updatedAt)) pending.set(page.id, page);
      failed = true;
      status('Save failed · retry', 'error');
      notify('Your changes could not be saved. Try again or download a backup.');
      throw error;
    }
  });
  writeChain.catch(() => {});
  return writeChain;
}
const scheduleFlush = debounce(() => { flush().catch(() => {}); }, 350);
$('.retry-save').addEventListener('click', () => { if (failed) flush().catch(() => {}); });
window.addEventListener('beforeunload', event => {
  if (pending.size || failed || $('.save-status').dataset.state === 'saving') {
    event.preventDefault();
    event.returnValue = '';
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flush().catch(() => {});
});

const sidebar = createSidebar({ onSelect: selectPage, onNew: newPage, onClose: closeNav });
shell.prepend(sidebar.root);
const mobileNavigation = matchMedia('(max-width: 680px)');
function syncNavigation() {
  const open = shell.classList.contains('nav-open');
  sidebar.root.inert = mobileNavigation.matches && !open;
  main.inert = mobileNavigation.matches && open;
}
mobileNavigation.addEventListener('change', () => {
  if (!mobileNavigation.matches) closeNav();
  else syncNavigation();
});
syncNavigation();
function updateSidebar() { sidebar.update(pages, activeId); }
const editor = createEditor({ onChange: content => queueChange({ content }) });
$('.content-panel').append(editor.root);
const study = createStudySections((key, html) => {
  const page = current();
  if (page) queueChange({ studySections: { ...page.studySections, [key]: html } });
});
$('.study-slot').append(study.root);
const editors = [editor, ...Object.values(study.editors)];
activeEditor = editor;
for (const instance of editors) instance.root.addEventListener('focusin', () => { activeEditor = instance; });
$('.toolbar-slot').append(createToolbar((command, value) => activeEditor.command(command, value)));
function setTab(next) {
  tab = next;
  $('.content-panel').hidden = next !== 'content';
  $('.study-slot').hidden = next !== 'study';
  activeEditor = next === 'content' ? editor : study.editors.notes;
  document.querySelectorAll('[data-tab]').forEach(button => {
    const selected = button.dataset.tab === next;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
}
document.querySelectorAll('[data-tab]').forEach(button => {
  button.onclick = () => setTab(button.dataset.tab);
  button.onkeydown = event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = tab === 'content' ? 'study' : 'content';
    setTab(next);
    $('[data-tab=' + next + ']').focus();
  };
});
function updateMeta() {
  const page = current();
  if (!page) return;
  $('.modified').textContent = 'Edited ' + readableDate(page.updatedAt);
  $('.print-heading h2').textContent = page.title || 'Untitled page';
  $('.print-heading p').textContent = page.tags.length ? 'Tags: ' + page.tags.join(', ') : '';
  const text = editors.map(instance => instance.root.innerText).join(' ').trim();
  $('.word-count').textContent = (text ? text.split(/\s+/).length : 0) + ' words';
}
function renderTags() {
  const holder = $('.page-tags');
  holder.replaceChildren();
  for (const tag of current()?.tags || []) {
    const chip = element('button', 'page-tag', tag + ' ×');
    chip.type = 'button';
    chip.setAttribute('aria-label', 'Remove tag ' + tag);
    chip.onclick = () => {
      queueChange({ tags: current().tags.filter(value => value !== tag) });
      renderTags();
    };
    holder.append(chip);
  }
}
function addTags() {
  const input = $('.tag-input');
  if (!current() || !input.value.trim()) return;
  queueChange({ tags: normalizeTags([...current().tags, ...input.value.split(',')]) });
  input.value = '';
  renderTags();
}
$('.tag-input').addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); addTags(); }
});
$('.tag-input').addEventListener('blur', addTags);
$('.title-input').addEventListener('input', event => queueChange({ title: event.target.value }));
function renderPage() {
  const page = current();
  $('.document-card').hidden = !page;
  $('.empty-workspace').hidden = !!page;
  if (!page) { updateSidebar(); return; }
  $('.title-input').value = page.title;
  $('.tag-input').value = '';
  editor.setContent(page.content);
  study.setContent(page.studySections);
  setTab('content');
  renderTags();
  updateSidebar();
  updateMeta();
}
async function selectPage(id) {
  if (id === activeId) { closeNav(); return; }
  try { scheduleFlush.cancel(); await flush(); } catch { return; }
  activeId = id;
  renderPage();
  closeNav();
}
async function newPage() {
  if (!db) return;
  try {
    scheduleFlush.cancel();
    await flush();
    const page = createPage();
    await savePage(db, page);
    pages.push(page);
    activeId = page.id;
    renderPage();
    closeNav();
    $('.title-input').focus();
    $('.title-input').select();
    status('Saved locally', 'saved');
  } catch { notify('Could not create a page.'); }
}
document.querySelectorAll('.new-page').forEach(button => button.onclick = newPage);
function confirmAction(title, message, label) {
  const dialog = $('.confirm-dialog');
  $('h2', dialog).textContent = title;
  $('p', dialog).textContent = message;
  $('.danger-button', dialog).textContent = label;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(resolve => { dialog.onclose = () => resolve(dialog.returnValue === 'confirm'); });
}
$('.delete-page').onclick = async () => {
  const page = current();
  if (!page || !await confirmAction('Delete page?', 'This page will be permanently removed from this notebook.', 'Delete page')) return;
  try {
    scheduleFlush.cancel();
    await flush();
    await deletePage(db, page.id);
    pages = pages.filter(item => item.id !== page.id);
    activeId = sortPages(pages)[0]?.id || '';
    renderPage();
    notify('Page deleted.');
  } catch { notify('Could not delete the page.'); }
};

const menu = $('.options-menu'), menuToggle = $('.options-toggle');
function closeMenu() { menu.hidden = true; menuToggle.setAttribute('aria-expanded', 'false'); }
menuToggle.onclick = () => {
  const open = menu.hidden;
  menu.hidden = !open;
  menuToggle.setAttribute('aria-expanded', String(open));
};
document.addEventListener('click', event => { if (!$('.options-wrap').contains(event.target)) closeMenu(); });
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openNav();
    sidebar.search.focus();
  }
  if (event.key === 'Escape') { closeMenu(); closeNav(); }
});
$('[data-action=backup]').onclick = () => {
  downloadFile(makeBackup(pages), 'application/json', 'folio-backup.json');
  closeMenu();
};
$('[data-action=markdown]').onclick = () => {
  const page = current();
  if (page) downloadFile(pageMarkdown(page), 'text/markdown', (page.title || 'folio-page').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md');
  closeMenu();
};
$('[data-action=print]').onclick = () => { closeMenu(); window.print(); };
$('[data-action=restore]').onclick = () => { closeMenu(); $('.restore-file').click(); };
$('.restore-file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    const restored = parseBackup(await file.text());
    if (!await confirmAction('Restore notebook?', 'This replaces all current pages. Download a backup first if you need to keep them.', 'Replace notebook')) return;
    scheduleFlush.cancel();
    await flush();
    const next = restored;
    await replacePages(db, next);
    pages = next;
    pending.clear();
    activeId = sortPages(pages)[0]?.id || '';
    renderPage();
    status('Saved locally', 'saved');
    notify('Notebook restored.');
  } catch (error) { notify(error.message || 'Could not restore backup.'); }
};

async function initialize() {
  try {
    db = await openNotebook();
    const initialized = await getSetting(db, 'initialized');
    if (!initialized) {
      let legacy;
      try { legacy = localStorage.getItem('spiral_notebook_workspace_v1'); } catch { /* No legacy storage available. */ }
      const initial = legacy ? migrateLegacy(JSON.parse(legacy)) : [createPage('Welcome to Folio')];
      if (!legacy) initial[0].content = '<p>Welcome to your digital notebook.</p><p>Use this space to collect ideas, keep meeting notes, or plan your next study session.</p><p>Try the formatting toolbar above, or open Study sections to organize your questions and takeaways.</p>';
      await importInitialPages(db, initial);
    }
    pages = validatePages(await loadPages(db));
    activeId = sortPages(pages)[0]?.id || '';
    applyTheme(await getSetting(db, 'theme'));
    renderPage();
    status('Saved locally', 'saved');
  } catch (error) {
    status('Notebook unavailable', 'error');
    notify(error.message || 'Could not open notebook.');
    main.inert = true;
    sidebar.root.inert = true;
    const notice = element('div', 'load-error', 'Notebook could not be opened. Reload the page to try again. Existing data has been left in place.');
    app.append(notice);
  }
}
initialize();

