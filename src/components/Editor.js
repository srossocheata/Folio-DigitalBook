import { element } from '../utils/helpers.js';

function requestLink() {
  const dialog = element('dialog', 'confirm-dialog link-dialog');
  const form = element('form');
  form.method = 'dialog';
  const heading = element('h2', '', 'Insert link');
  const label = element('label', '', 'Web or email address');
  const input = element('input');
  input.type = 'url';
  input.required = true;
  input.placeholder = 'https://example.com';
  label.append(input);
  const actions = element('div', 'dialog-actions');
  const cancel = element('button', '', 'Cancel');
  cancel.value = 'cancel';
  cancel.formNoValidate = true;
  const insert = element('button', '', 'Insert link');
  insert.value = 'insert';
  actions.append(cancel, insert);
  form.append(heading, label, actions);
  form.addEventListener('submit', event => {
    if (event.submitter === insert && !/^(https?:\/\/|mailto:)/i.test(input.value.trim())) {
      event.preventDefault();
      input.setCustomValidity('Enter an http, https, or email address.');
      input.reportValidity();
    }
  });
  input.addEventListener('input', () => input.setCustomValidity(''));
  dialog.append(form);
  document.body.append(dialog);
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      const value = dialog.returnValue === 'insert' ? input.value.trim() : '';
      dialog.remove();
      resolve(value);
    }, { once: true });
    dialog.showModal();
    input.focus();
  });
}

// Render the formatting used by the notebook from a detached document.
export function renderRichText(target, html) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  const allowed = new Set(['P','DIV','BR','B','STRONG','I','EM','U','H2','H3','H4','UL','OL','LI','PRE','CODE','A','INPUT','BLOCKQUOTE']);
  function copy(node, parent) {
    if (node.nodeType === 3) { parent.append(document.createTextNode(node.textContent)); return; }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (!allowed.has(tag)) { for (const child of node.childNodes) copy(child, parent); return; }
    if (tag === 'INPUT' && node.getAttribute('type') !== 'checkbox') return;
    const el = document.createElement(tag.toLowerCase());
    if (tag === 'A') {
      const href = node.getAttribute('href') || '';
      if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) el.setAttribute('href', href);
    }
    if (tag === 'INPUT') {
      el.type = 'checkbox';
      el.setAttribute('aria-label', 'Checklist item');
      el.checked = node.hasAttribute('checked');
      if (el.checked) el.setAttribute('checked', '');
      el.contentEditable = 'false';
    }
    parent.append(el);
    for (const child of node.childNodes) copy(child, el);
  }
  target.replaceChildren();
  for (const child of doc.body.childNodes) copy(child, target);
}

export function createEditor({ onChange }) {
  const root = element('div', 'rich-editor');
  root.contentEditable = 'true';
  root.setAttribute('role', 'textbox');
  root.setAttribute('aria-label', 'Page content');
  root.setAttribute('aria-multiline', 'true');
  root.dataset.placeholder = 'Start writing your page…';
  let range = null;
  const remember = () => {
    const selection = window.getSelection();
    if (selection?.rangeCount && root.contains(selection.anchorNode) && root.contains(selection.focusNode)) {
      range = selection.getRangeAt(0).cloneRange();
    }
  };
  document.addEventListener('selectionchange', remember);
  const changed = () => onChange(root.innerHTML);
  root.addEventListener('input', changed);
  root.addEventListener('change', event => {
    if (event.target instanceof HTMLInputElement && event.target.type === 'checkbox') {
      event.target.toggleAttribute('checked', event.target.checked);
      changed();
    }
  });
  root.addEventListener('paste', event => {
    event.preventDefault();
    document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
  });
  function restoreSelection() {
    root.focus();
    if (range && root.contains(range.startContainer)) {
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }
  async function command(name, value) {
    restoreSelection();
    if (name === 'code') document.execCommand('formatBlock', false, 'pre');
    else if (name === 'checklist') document.execCommand('insertHTML', false, '<input type="checkbox" contenteditable="false" aria-label="Checklist item"> Task ');
    else if (name === 'link') {
      const url = await requestLink();
      if (!url) return;
      restoreSelection();
      if (window.getSelection()?.isCollapsed) {
        const link = document.createElement('a');
        link.href = url;
        link.textContent = url;
        document.execCommand('insertHTML', false, link.outerHTML);
      } else document.execCommand('createLink', false, url);
    } else document.execCommand(name, false, value);
    changed();
    remember();
  }
  return {
    root, command,
    setContent(html) { renderRichText(root, html); range = null; },
    destroy() { document.removeEventListener('selectionchange', remember); }
  };
}

