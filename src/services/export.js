const escapeMarkdown = text => text.replace(/([\\`*_\[\]])/g, '\\$1');

export function htmlToMarkdown(html) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  function walk(node, depth = 0) {
    if (node.nodeType === 3) return escapeMarkdown(node.textContent);
    if (node.nodeType !== 1) return '';
    const tag = node.tagName.toLowerCase();
    if (tag === 'br') return '\n';
    if (tag === 'input' && node.getAttribute('type') === 'checkbox') {
      if (node.closest('li')) return '';
      return '- [' + (node.hasAttribute('checked') ? 'x' : ' ') + '] ';
    }
    if (tag === 'pre') return '\n\n```\n' + node.textContent + '\n```\n\n';
    const inner = [...node.childNodes].map(child => walk(child, depth + (tag === 'ul' || tag === 'ol' ? 1 : 0))).join('');
    if (tag === 'b' || tag === 'strong') return '**' + inner + '**';
    if (tag === 'i' || tag === 'em') return '*' + inner + '*';
    if (tag === 'code') return '`' + node.textContent + '`';
    if (tag === 'a') return '[' + inner + '](' + (node.getAttribute('href') || '') + ')';
    if (/^h[1-6]$/.test(tag)) return '\n\n' + '#'.repeat(Number(tag[1])) + ' ' + inner + '\n\n';
    if (tag === 'li') {
      const parent = node.parentElement;
      const index = [...parent.children].indexOf(node) + 1;
      const check = node.querySelector('input[type=checkbox]');
      const prefix = check ? '- [' + (check.checked || check.hasAttribute('checked') ? 'x' : ' ') + '] ' : parent.tagName === 'OL' ? index + '. ' : '- ';
      return '  '.repeat(Math.max(0, depth - 1)) + prefix + inner.trim() + '\n';
    }
    if (tag === 'ul' || tag === 'ol') return '\n' + inner + '\n';
    if (tag === 'p' || tag === 'div') return inner + '\n\n';
    return inner;
  }
  return [...doc.body.childNodes].map(node => walk(node)).join('').trim();
}
export function pageMarkdown(page) {
  const parts = ['# ' + (page.title || 'Untitled page')];
  if (page.tags.length) parts.push('Tags: ' + page.tags.join(', '));
  if (page.content) parts.push(htmlToMarkdown(page.content));
  for (const [key, title] of [['cues', 'Cues & Questions'], ['notes', 'Notes'], ['summary', 'Summary']]) {
    if (page.studySections[key]) parts.push('## ' + title + '\n\n' + htmlToMarkdown(page.studySections[key]));
  }
  return parts.join('\n\n') + '\n';
}

