import { element } from '../utils/helpers.js';
import { createEditor } from './Editor.js';

export function createStudySections(onChange) {
  const root = element('section', 'study-panel');
  root.setAttribute('aria-label', 'Study sections');
  const heading = element('div', 'study-heading');
  heading.append(element('span', 'eyebrow', 'Study tools'), element('h2', '', 'Study sections'));
  root.append(heading);
  const editors = {};
  for (const [key, title, hint] of [
    ['cues', 'Cues & Questions', 'Key questions and prompts'],
    ['notes', 'Notes', 'Supporting details'],
    ['summary', 'Summary', 'Your main takeaways']
  ]) {
    const section = element('div', 'study-section');
    const label = element('h3', '', title);
    const editor = createEditor({ onChange: html => onChange(key, html) });
    editor.root.dataset.placeholder = hint + '…';
    editor.root.setAttribute('aria-label', title);
    editors[key] = editor;
    section.append(label, editor.root);
    root.append(section);
  }
  return {
    root, editors,
    setContent(sections) { for (const key of Object.keys(editors)) editors[key].setContent(sections[key]); },
    destroy() { for (const editor of Object.values(editors)) editor.destroy(); }
  };
}

