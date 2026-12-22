// Keeps one project, including its media files, in this browser.
let opening = null;

function open() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('video-editor', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('kv');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opening;
}

async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', mode);
    const request = action(tx.objectStore('kv'));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = tx.onabort = () => reject(tx.error || request.error);
  });
}

export const read = (key) => run('readonly', (s) => s.get(key));
export const write = (key, value) => run('readwrite', (s) => s.put(value, key));
// Without a key: everything of the project. The AI story is kept, because its pictures and videos cost credit.
export const erase = (key) => run('readwrite', (s) => {
  if (key) return s.delete(key);
  s.delete(IDBKeyRange.upperBound('story', true));
  return s.delete(IDBKeyRange.lowerBound('story', true));
});
