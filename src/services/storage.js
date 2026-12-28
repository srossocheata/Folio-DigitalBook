import { validatePage, validatePages } from '../utils/validators.js';

const DB_NAME = 'folio-notebook';
const VERSION = 1;

export function openNotebook() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('pages')) db.createObjectStore('pages', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings');
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other Folio tabs and reload.'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

function transact(db, stores, mode, action) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    let result;
    try { result = action(tx); } catch (error) { tx.abort(); reject(error); return; }
    tx.oncomplete = () => resolve(typeof result === 'function' ? result() : result);
    tx.onerror = () => reject(tx.error || new Error('Database operation failed.'));
    tx.onabort = () => reject(tx.error || new Error('Database operation was cancelled.'));
  });
}

export const loadPages = db => transact(db, ['pages'], 'readonly', tx => {
  const request = tx.objectStore('pages').getAll();
  return () => request.result;
});
export const savePage = (db, page) => transact(db, ['pages'], 'readwrite', tx => {
  tx.objectStore('pages').put(validatePage(page));
});
export const deletePage = (db, id) => transact(db, ['pages'], 'readwrite', tx => {
  tx.objectStore('pages').delete(id);
});
export const getSetting = (db, key) => transact(db, ['settings'], 'readonly', tx => {
  const request = tx.objectStore('settings').get(key);
  return () => request.result;
});
export const setSetting = (db, key, value) => transact(db, ['settings'], 'readwrite', tx => {
  tx.objectStore('settings').put(value, key);
});
export const replacePages = (db, pages) => {
  const valid = validatePages(pages);
  return transact(db, ['pages'], 'readwrite', tx => {
    const store = tx.objectStore('pages');
    store.clear();
    valid.forEach(page => store.put(page));
  });
};
export const importInitialPages = (db, pages) => {
  const valid = validatePages(pages);
  return transact(db, ['pages', 'settings'], 'readwrite', tx => {
    valid.forEach(page => tx.objectStore('pages').put(page));
    tx.objectStore('settings').put(true, 'initialized');
  });
};

