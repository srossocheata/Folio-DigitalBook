export function pageText(page) {
  return [page.title, ...page.tags, page.content, ...Object.values(page.studySections)]
    .join(' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').toLowerCase();
}
export function searchPages(pages, query = '', tag = '') {
  const q = query.trim().toLowerCase();
  return pages.filter(page => (!tag || page.tags.includes(tag)) && (!q || pageText(page).includes(q)));
}
export function allTags(pages) {
  return [...new Set(pages.flatMap(page => page.tags))].sort();
}

