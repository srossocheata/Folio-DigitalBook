import { element } from '../utils/helpers.js';
import { icon } from './icons.js';

export function createToolbar(onCommand) {
  const root = element('div', 'toolbar');
  root.setAttribute('role', 'toolbar');
  root.setAttribute('aria-label', 'Text formatting');
  const format = element('select', 'format-select');
  format.setAttribute('aria-label', 'Paragraph style');
  for (const [value, label] of [['p', 'Paragraph'], ['h2', 'Heading 1'], ['h3', 'Heading 2']]) {
    const option = element('option', '', label);
    option.value = value;
    format.append(option);
  }
  format.onchange = () => onCommand('formatBlock', format.value);
  root.append(format, element('span', 'tool-divider'));
  const controls = [
    ['bold', 'Bold', 'B'], ['italic', 'Italic', 'I'], ['underline', 'Underline', 'U'],
    ['insertUnorderedList', 'Bulleted list', 'list'], ['insertOrderedList', 'Numbered list', '1.'],
    ['checklist', 'Checklist', 'task'], ['code', 'Code block', 'code'], ['link', 'Insert link', 'link'],
    ['undo', 'Undo', '↶'], ['redo', 'Redo', '↷']
  ];
  for (const [command, label, symbol] of controls) {
    const button = element('button', 'tool-button tool-' + command);
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    if (['list', 'task', 'code', 'link'].includes(symbol)) button.append(icon(symbol));
    else button.textContent = symbol;
    button.addEventListener('mousedown', event => event.preventDefault());
    button.onclick = () => onCommand(command);
    root.append(button);
  }
  return root;
}

