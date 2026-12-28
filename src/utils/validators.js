import { normalizeTags } from '../state/notebook.js';

export function validatePage(page) {
  if (!page || typeof page !== 'object' || typeof page.id !== 'string' || !page.id.trim() ||
      typeof page.title !== 'string' || typeof page.content !== 'string' ||
      !Array.isArray(page.tags) || !page.tags.every(tag => typeof tag === 'string') ||
      !page.studySections || !['cues', 'notes', 'summary'].every(key => typeof page.studySections[key] === 'string') ||
      !['default', 'lined', 'dots'].includes(page.paperStyle) ||
      !['createdAt', 'updatedAt'].every(key => typeof page[key] === 'string' && Number.isFinite(Date.parse(page[key])))) {
    throw new Error('A page has an invalid format.');
  }
  return {
    id: page.id, title: page.title, content: page.content, tags: normalizeTags(page.tags),
    studySections: { cues: page.studySections.cues, notes: page.studySections.notes, summary: page.studySections.summary },
    paperStyle: page.paperStyle, createdAt: new Date(page.createdAt).toISOString(),
    updatedAt: new Date(page.updatedAt).toISOString()
  };
}

export function validatePages(pages) {
  if (!Array.isArray(pages)) throw new Error('The backup does not contain pages.');
  const result = pages.map(validatePage);
  if (new Set(result.map(page => page.id)).size !== result.length) throw new Error('Duplicate page IDs found.');
  return result;
}

