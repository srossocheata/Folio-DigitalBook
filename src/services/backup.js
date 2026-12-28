import { validatePages } from '../utils/validators.js';
import { createPage } from '../state/notebook.js';

export function makeBackup(pages) {
  return JSON.stringify({ format: 'folio', version: 1, exportedAt: new Date().toISOString(), pages: validatePages(pages) }, null, 2);
}
export function parseBackup(text) {
  const data = JSON.parse(text);
  if (data?.format !== 'folio' || data.version !== 1) throw new Error('Choose a supported Folio backup.');
  return validatePages(data.pages);
}

// Converts the previous workspace format once, leaving its original copy in place.
export function migrateLegacy(data) {
  if (!data?.pages || typeof data.pages !== 'object') throw new Error('The previous notebook could not be read.');
  const result = [];
  const ids = new Set();
  for (const [section, pages] of Object.entries(data.pages)) {
    if (!Array.isArray(pages)) continue;
    for (const old of pages) {
      if (!old || typeof old !== 'object') continue;
      const page = createPage(old.title || 'Untitled page');
      if (typeof old.id === 'string' && !ids.has(old.id)) page.id = old.id;
      ids.add(page.id);
      page.tags = [...new Set([...(typeof old.tags === 'string' ? old.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : []), section.toLowerCase()])];
      page.content = typeof old.content === 'string' ? old.content : '';
      for (const key of ['cues', 'notes', 'summary']) {
        const source = key === 'cues' ? 'cue' : key;
        page.studySections[key] = typeof old.cornell?.[source] === 'string' ? old.cornell[source] : '';
      }
      if (old.template === 'lined' || old.template === 'dot') page.paperStyle = old.template === 'dot' ? 'dots' : 'lined';
      result.push(page);
    }
  }
  return validatePages(result);
}

