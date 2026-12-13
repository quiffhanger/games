// Glow Sketch — IndexedDB storage for the gallery and the work in progress.
// Everything is best-effort: if IndexedDB is unavailable (some private
// browsing modes) the app still draws, it just can't keep pictures.

let dbp = null;

function db() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('no indexedDB'));
      const req = indexedDB.open('glow-sketch', 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        d.createObjectStore('pictures', { keyPath: 'id' });
        d.createObjectStore('state');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    dbp.catch(() => {});
  }
  return dbp;
}

function run(store, mode, fn) {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const t = d.transaction(store, mode);
        const req = fn(t.objectStore(store));
        t.oncomplete = () => resolve(req ? req.result : undefined);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      }),
  );
}

export const putPicture = (pic) => run('pictures', 'readwrite', (s) => s.put(pic));
export const deletePicture = (id) => run('pictures', 'readwrite', (s) => s.delete(id));
export const getPicture = (id) => run('pictures', 'readonly', (s) => s.get(id));
export const listPictures = () =>
  run('pictures', 'readonly', (s) => s.getAll()).then((all) => all.sort((a, b) => b.updated - a.updated));

export const putState = (key, value) => run('state', 'readwrite', (s) => s.put(value, key));
export const getState = (key) => run('state', 'readonly', (s) => s.get(key));
