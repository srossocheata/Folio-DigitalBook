import { uid } from '../utils/helpers.js';

export function createPage(title = 'Untitled page') {
  const now = new Date().toISOString();
  return {
    id: uid(), title, content: '', tags: [],
    studySections: { cues: '', notes: '', summary: '' },
    paperStyle: 'default', createdAt: now, updatedAt: now
  };
}

export function touchPage(page, changes) {
  return { ...page, ...changes, updatedAt: new Date().toISOString() };
}

export function normalizeTags(value) {
  const items = Array.isArray(value) ? value : String(value).split(',');
  return [...new Set(items.map(tag => String(tag).trim().toLowerCase()).filter(Boolean))].slice(0, 30);
}

export function sortPages(pages) {
  return [...pages].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

