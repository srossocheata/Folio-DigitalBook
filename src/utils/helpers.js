export const $ = (selector, root = document) => root.querySelector(selector);
export const uid = () => globalThis.crypto?.randomUUID?.() || 'page-' + Date.now() + '-' + Math.random().toString(36).slice(2);
export const debounce = (fn, delay) => {
  let timer;
  const run = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
  run.cancel = () => clearTimeout(timer);
  return run;
};
export function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}
export function readableDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}
export function downloadFile(text, type, name) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

