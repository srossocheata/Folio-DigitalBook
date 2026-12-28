import { element } from '../utils/helpers.js';
import { icon, iconButton } from './icons.js';
import { renderPageList } from './PageList.js';
import { allTags, searchPages } from '../services/search.js';
import { sortPages } from '../state/notebook.js';

export function createSidebar({ onSelect, onNew, onFilter, onClose }) {
  const root = element('aside', 'sidebar');
  root.setAttribute('aria-label', 'Notebook navigation');
  const brand = element('div', 'brand');
  const mark = element('span', 'brand-mark');
  mark.append(icon('book'));
  const name = element('div', 'brand-name');
  name.append(element('strong', '', 'Folio'), element('small', '', 'DIGITAL NOTEBOOK'));
  brand.append(mark, name, iconButton('menu', 'Close navigation', onClose));
  brand.lastChild.classList.add('close-nav');
  const searchWrap = element('div', 'side-search');
  const search = element('input');
  search.type = 'search';
  search.placeholder = 'Search pages…';
  search.setAttribute('aria-label', 'Search page titles and content');
  searchWrap.append(icon('search'), search);
  const heading = element('div', 'side-heading');
  heading.append(element('span', 'eyebrow', 'Your notebook'), iconButton('plus', 'Create page', onNew));
  const list = element('nav', 'page-list');
  list.setAttribute('aria-label', 'Notebook pages');
  const tagsHeading = element('div', 'eyebrow side-tags-heading', 'Tags');
  const tags = element('div', 'tag-filters');
  root.append(brand, searchWrap, heading, list, tagsHeading, tags);
  let query = '', tag = '', current = [], activeId = '';
  function refresh() {
    const values = allTags(current);
    if (tag && !values.includes(tag)) tag = '';
    renderPageList(list, sortPages(searchPages(current, query, tag)), activeId, onSelect);
    tags.replaceChildren();
    if (!values.length) tags.append(element('span', 'side-empty', 'Add tags to a page to filter here.'));
    for (const value of ['', ...values]) {
      const button = element('button', 'tag-chip' + (value === tag ? ' active' : ''), value || 'All tags');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(value === tag));
      button.onclick = () => { tag = value; refresh(); onFilter?.(tag); };
      tags.append(button);
    }
  }
  const searchChanged = (() => {
    let timer;
    return () => {
      clearTimeout(timer);
      timer = setTimeout(() => { query = search.value; refresh(); }, 180);
    };
  })();
  search.addEventListener('input', searchChanged);
  return {
    root, search,
    update(pages, id) { current = pages; activeId = id; refresh(); }
  };
}

