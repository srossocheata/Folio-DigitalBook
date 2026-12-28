export const SECTIONS = [
  { id: 'classes', label: 'Classes', icon: 'cap' },
  { id: 'work', label: 'Work', icon: 'briefcase' },
  { id: 'research', label: 'Research', icon: 'compass' },
  { id: 'journal', label: 'Journal', icon: 'sun' }
];
export const STORAGE_KEY = 'spiral_notebook_workspace_v1';
export const THEME_KEY = 'spiral_notebook_theme_v1';
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function newPage(template = 'lined') {
  return { id: globalThis.crypto?.randomUUID?.() || `p_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    title: '', date: today(), tags: '', template, content: '', cornell: { cue: '', notes: '', summary: '' } };
}
export function initialState() {
  const pages = Object.fromEntries(SECTIONS.map(s => [s.id, [newPage()]]));
  pages.classes[0].title = 'Welcome to Folio';
  pages.classes[0].tags = 'getting started';
  pages.classes[0].content = '<p>Your digital notebook is ready. Start writing here.</p><p>Use the sections on the left to organize your pages. Try the paper selector to switch between lined, dot grid, and Cornell layouts.</p><p>Your changes save locally in this browser. Use the notebook options menu to download a backup.</p>';
  return { activeSection: 'classes', activePageIndex: Object.fromEntries(SECTIONS.map(s => [s.id, 0])), pages };
}
export function normalizeState(value) {
  if (!value || typeof value !== 'object' || !value.pages || typeof value.pages !== 'object') throw new Error('This file does not contain a notebook.');
  const pages = {};
  const activePageIndex = {};
  const string = v => typeof v === 'string' ? v : '';
  for (const sec of SECTIONS) {
    if (!Array.isArray(value.pages[sec.id])) throw new Error(`Missing section: ${sec.label}.`);
    pages[sec.id] = value.pages[sec.id].map(p => {
      if (!p || typeof p !== 'object') throw new Error('Invalid page in notebook.');
      const base = newPage();
      return { ...base, id: string(p.id) || base.id, title: string(p.title), date: string(p.date) || base.date,
        tags: string(p.tags), template: ['lined', 'dot', 'cornell'].includes(p.template) ? p.template : 'lined',
        content: string(p.content), cornell: { cue: string(p.cornell?.cue), notes: string(p.cornell?.notes), summary: string(p.cornell?.summary) },
        mergedCornell: typeof p.mergedCornell === 'string' ? p.mergedCornell : undefined };
    });
    if (!pages[sec.id].length) pages[sec.id].push(newPage());
    const idx = Number.isInteger(value.activePageIndex?.[sec.id]) ? value.activePageIndex[sec.id] : 0;
    activePageIndex[sec.id] = Math.max(0, Math.min(idx, pages[sec.id].length - 1));
  }
  return { pages, activePageIndex, activeSection: SECTIONS.some(s => s.id === value.activeSection) ? value.activeSection : 'classes' };
}
export function changeTemplate(page, next) {
  const previous = page.template;
  if (previous === next || !['lined', 'dot', 'cornell'].includes(next)) return;
  if (previous === 'cornell' && next !== 'cornell') {
    const { cue, notes, summary } = page.cornell;
    page.content = (cue ? `<p><b>Cues</b></p>${cue}` : '') + notes + (summary ? `<p><b>Summary</b></p>${summary}` : '');
    page.mergedCornell = page.content;
  } else if (next === 'cornell' && previous !== 'cornell') {
    if (page.content !== page.mergedCornell) page.cornell = { cue: '', notes: page.content, summary: '' };
  }
  page.template = next;
}
