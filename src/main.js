import './style.css';
import { SECTIONS, STORAGE_KEY, THEME_KEY, newPage, initialState, normalizeState, changeTemplate } from './model.js';

const $ = id => document.getElementById(id);
const paths = {
  book: '<path d="M3 5.5c3-1 6-1 9 1.5 3-2.5 6-2.5 9-1.5v13c-3-1-6-1-9 1.5-3-2.5-6-2.5-9-1.5zM12 7v13"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  moon: '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5zM6 11v5c4 3 8 3 12 0v-5m4-2v7"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12c6 4 12 4 18 0"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-3 6-5 2 3-6z"/>',
  page: '<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h7"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h2m-2 6h2m-2 6h2"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H4v13h4"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ''}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
let state;
try {
  const raw = localStorage.getItem(STORAGE_KEY);
  state = raw ? normalizeState(JSON.parse(raw)) : initialState();
} catch {
  state = initialState();
  $('save-status').textContent = 'Could not load saved notes';
  $('save-status').classList.add('error');
}
let saveTimer, toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2600);
}
function save() {
  clearTimeout(saveTimer);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    $('save-status').textContent = 'Saved locally';
    $('save-status').classList.remove('error');
  } catch {
    $('save-status').textContent = 'Save failed — download a backup';
    $('save-status').classList.add('error');
  }
}
function scheduleSave() {
  $('save-status').textContent = 'Saving…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 250);
}
window.addEventListener('pagehide', save);
const pages = () => state.pages[state.activeSection];
const index = () => state.activePageIndex[state.activeSection];
const page = () => pages()[index()];
const section = () => SECTIONS.find(s => s.id === state.activeSection);
function button(className, content, action) {
  const el = document.createElement('button');
  el.className = className;
  el.innerHTML = content;
  el.addEventListener('click', action);
  return el;
}
function go(sec, idx) {
  state.activeSection = sec;
  state.activePageIndex[sec] = idx;
  render();
  save();
}
function renderNavigation() {
  $('sections').replaceChildren();
  let total = 0;
  for (const sec of SECTIONS) {
    const count = state.pages[sec.id].length;
    total += count;
    const el = button('section-button' + (sec.id === state.activeSection ? ' active' : ''),
      `${icon(sec.icon)}<span>${sec.label}</span><span class="count">${count}</span>`,
      () => go(sec.id, state.activePageIndex[sec.id]));
    el.setAttribute('aria-current', sec.id === state.activeSection ? 'true' : 'false');
    $('sections').append(el);
  }
  $('total-count').textContent = `${total} pages`;
  $('pages-label').textContent = section().label + ' pages';
  $('page-list').replaceChildren();
  pages().forEach((p, i) => {
    const el = button('page-button' + (i === index() ? ' active' : ''), icon('page') + '<span></span>', () => go(state.activeSection, i));
    el.querySelector('span').textContent = p.title || 'Untitled page';
    if (i === index()) el.setAttribute('aria-current', 'page');
    $('page-list').append(el);
  });
}
function updateCount() {
  const text = page().template === 'cornell'
    ? ['cue', 'notes', 'summary'].map(id => $(id).innerText).join(' ')
    : $('standard').innerText;
  const count = text.trim() ? text.trim().split(/\s+/).length : 0;
  $('word-count').textContent = `${count} ${count === 1 ? 'word' : 'words'}`;
}
function render() {
  const p = page();
  $('breadcrumb').textContent = 'Notebook / ' + section().label;
  $('view-title').textContent = 'Writing desk';
  $('badge').textContent = section().label;
  $('title').value = p.title;
  $('date').value = p.date;
  $('tags').value = p.tags;
  $('template').value = p.template;
  const cornell = p.template === 'cornell';
  $('standard').hidden = cornell;
  $('cornell').hidden = !cornell;
  $('standard').className = 'writing ' + (p.template === 'dot' ? 'dot' : 'lined');
  $('standard').innerHTML = p.content;
  for (const id of ['cue', 'notes', 'summary']) $(id).innerHTML = p.cornell[id];
  $('position').textContent = `Page ${index() + 1} of ${pages().length}`;
  $('page-number').textContent = String(index() + 1).padStart(2, '0');
  $('prev').disabled = index() === 0;
  $('next').disabled = index() === pages().length - 1;
  renderNavigation();
  updateCount();
}
function syncEditor() {
  const p = page();
  p.title = $('title').value;
  p.date = $('date').value;
  p.tags = $('tags').value;
  if (p.template === 'cornell') {
    for (const id of ['cue', 'notes', 'summary']) p.cornell[id] = $(id).innerHTML;
  } else {
    p.content = $('standard').innerHTML;
  }
  updateCount();
  scheduleSave();
}
for (const id of ['title', 'date', 'tags', 'standard', 'cue', 'notes', 'summary']) {
  $(id).addEventListener('input', () => {
    syncEditor();
    if (id === 'title') renderNavigation();
  });
}
$('template').addEventListener('change', () => {
  changeTemplate(page(), $('template').value);
  render();
  save();
});
function addPage() {
  pages().push(newPage(page().template));
  go(state.activeSection, pages().length - 1);
  $('title').focus();
  toast('Page added');
}
$('new-page').onclick = addPage;
$('quick-new').onclick = addPage;
$('prev').onclick = () => { if (index() > 0) go(state.activeSection, index() - 1); };
$('next').onclick = () => { if (index() + 1 < pages().length) go(state.activeSection, index() + 1); };
$('duplicate').onclick = () => {
  const copy = structuredClone(page());
  copy.id = newPage().id;
  copy.title = (copy.title || 'Untitled page') + ' (Copy)';
  pages().splice(index() + 1, 0, copy);
  go(state.activeSection, index() + 1);
  toast('Page duplicated');
};
function confirmAction(title, message, action) {
  const dialog = $('confirm-dialog');
  $('dialog-title').textContent = title;
  $('dialog-message').textContent = message;
  dialog.returnValue = '';
  dialog.onclose = () => { if (dialog.returnValue === 'confirm') action(); };
  dialog.showModal();
}
$('delete').onclick = () => confirmAction('Delete this page?', 'This removes the page from this notebook.', () => {
  const idx = index();
  if (pages().length === 1) pages()[0] = newPage();
  else pages().splice(idx, 1);
  go(state.activeSection, Math.max(0, Math.min(idx - 1, pages().length - 1)));
  toast('Page deleted');
});
// Preserve the writing selection when using the formatting toolbar.
let savedRange = null;
document.addEventListener('selectionchange', () => {
  const selection = window.getSelection();
  if (selection?.rangeCount && selection.anchorNode?.parentElement?.closest('.writing')) {
    savedRange = selection.getRangeAt(0).cloneRange();
  }
});
document.querySelectorAll('[data-command], #code').forEach(el => {
  el.addEventListener('mousedown', e => e.preventDefault());
  el.addEventListener('click', () => {
    if (!savedRange || !savedRange.startContainer.isConnected) {
      (page().template === 'cornell' ? $('notes') : $('standard')).focus();
    } else {
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(savedRange);
    }
    if (el.id === 'code') document.execCommand('insertHTML', false, '<pre>Write code here</pre><p><br></p>');
    else document.execCommand(el.dataset.command, false);
    syncEditor();
  });
});

function plain(html) {
  const el = document.createElement('div');
  el.innerHTML = html || '';
  return el.textContent || '';
}
function bodyParts(p) {
  return p.template === 'cornell' ? [p.cornell.cue, p.cornell.notes, p.cornell.summary] : [p.content];
}
function closeSearch() {
  $('search-panel').hidden = true;
}
$('search').addEventListener('input', () => {
  const q = $('search').value.trim().toLowerCase();
  $('results').replaceChildren();
  if (!q) return closeSearch();
  let count = 0;
  for (const sec of SECTIONS) {
    state.pages[sec.id].forEach((p, i) => {
      const body = bodyParts(p).map(plain).join(' ');
      if (![p.title, p.tags, p.date, body].join(' ').toLowerCase().includes(q)) return;
      count++;
      const el = button('', '', () => {
        go(sec.id, i);
        $('search').value = '';
        closeSearch();
      });
      el.append(document.createTextNode(p.title || 'Untitled page'));
      const meta = document.createElement('small');
      meta.textContent = sec.label + ' · Page ' + (i + 1);
      el.append(meta);
      $('results').append(el);
    });
  }
  if (!count) $('results').textContent = 'No matching pages.';
  $('search-panel').hidden = false;
});
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    $('search').focus();
    $('search').select();
  }
  if (e.key === 'Escape') {
    $('menu').hidden = true;
    $('menu-toggle').setAttribute('aria-expanded', 'false');
    closeSearch();
  }
});
function setMenu(open) {
  $('menu').hidden = !open;
  $('menu-toggle').setAttribute('aria-expanded', String(open));
}
$('menu-toggle').onclick = () => setMenu($('menu').hidden);
document.addEventListener('click', e => {
  if (!$('menu').contains(e.target) && !$('menu-toggle').contains(e.target)) setMenu(false);
});
function download(content, type, filename) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('backup').onclick = () => {
  download(JSON.stringify(state, null, 2), 'application/json', 'folio-notebook-backup.json');
  setMenu(false);
  toast('Backup downloaded');
};
$('restore').onclick = () => {
  setMenu(false);
  $('restore-file').click();
};
$('restore-file').onchange = async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const restored = normalizeState(JSON.parse(await file.text()));
    confirmAction('Restore notebook?', 'This replaces the current notebook. Download a backup first if you want to keep it.', () => {
      state = restored;
      render();
      save();
      toast('Notebook restored');
    });
  } catch (err) {
    toast(err.message || 'Could not read backup');
  }
};
$('print').onclick = () => { setMenu(false); window.print(); };
function toMarkdown(html) {
  const root = document.createElement('div');
  root.innerHTML = html || '';
  function walk(node, depth = 0) {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = node.tagName.toLowerCase();
    if (tag === 'br') return '\n';
    if (tag === 'pre') return '\n\n```\n' + node.textContent + '\n```\n\n';
    const inner = [...node.childNodes].map(n => walk(n, depth + (tag === 'ul' || tag === 'ol' ? 1 : 0))).join('');
    if (tag === 'b' || tag === 'strong') return '**' + inner + '**';
    if (tag === 'i' || tag === 'em') return '*' + inner + '*';
    if (tag === 'code') return '`' + inner + '`';
    if (tag === 'u') return inner;
    if (tag === 'li') return (node.parentElement?.tagName === 'OL' ? '1. ' : '- ') + inner.trim() + '\n';
    if (tag === 'p' || tag === 'div' || tag === 'ul' || tag === 'ol') return '\n' + inner + '\n';
    if (/^h[1-6]$/.test(tag)) return '\n' + '#'.repeat(Number(tag[1])) + ' ' + inner + '\n\n';
    if (tag === 'blockquote') return '\n> ' + inner + '\n';
    return inner;
  }
  return [...root.childNodes].map(n => walk(n)).join('').trim();
}
$('markdown').onclick = () => {
  const p = page();
  let md = '# ' + (p.title || 'Untitled page') + '\n\n';
  md += '- **Section:** ' + section().label + '\n- **Date:** ' + p.date + '\n';
  if (p.tags) md += '- **Tags:** ' + p.tags + '\n';
  md += '\n---\n\n';
  if (p.template === 'cornell') {
    for (const [key, label] of [['cue', 'Cues & Questions'], ['notes', 'Notes'], ['summary', 'Summary']]) {
      md += '## ' + label + '\n\n' + toMarkdown(p.cornell[key]) + '\n\n';
    }
  } else md += toMarkdown(p.content) + '\n';
  const name = (p.title || 'notebook-page').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'notebook-page';
  download(md, 'text/markdown;charset=utf-8', name + '.md');
  setMenu(false);
  toast('Markdown downloaded');
};
function applyTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  $('theme').innerHTML = icon(dark ? 'sun' : 'moon');
  $('theme').setAttribute('aria-label', dark ? 'Switch to light appearance' : 'Switch to dark appearance');
  try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch { /* Appearance remains active for this session. */ }
}
let dark = false;
try { dark = localStorage.getItem(THEME_KEY) === 'dark'; } catch { /* Use light appearance. */ }
applyTheme(dark);
$('theme').onclick = () => applyTheme(!document.documentElement.classList.contains('dark'));
render();
