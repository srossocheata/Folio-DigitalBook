import { element, readableDate } from '../utils/helpers.js';
import { icon } from './icons.js';

export function renderPageList(container, pages, activeId, onSelect) {
  container.replaceChildren();
  if (!pages.length) {
    container.append(element('p', 'side-empty', 'No pages to show.'));
    return;
  }
  for (const page of pages) {
    const button = element('button', 'page-item' + (page.id === activeId ? ' selected' : ''));
    button.type = 'button';
    if (page.id === activeId) button.setAttribute('aria-current', 'page');
    const detail = element('span', 'page-item-detail');
    detail.append(element('strong', '', page.title || 'Untitled page'), element('small', '', readableDate(page.updatedAt)));
    button.append(icon('page'), detail);
    button.addEventListener('click', () => onSelect(page.id));
    container.append(button);
  }
}

