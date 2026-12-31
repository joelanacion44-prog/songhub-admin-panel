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
// Without a key: everything of the project. The AI story and the AI clips are kept, because they cost credit or a long wait, the photo and the recordings have their own page, the picture belongs to the chat with the bots, and the brand is for every project.
const KEPT = ['brand', 'chatPicture', 'gen', 'gflow', 'newProject', 'nodeMedia', 'nodes', 'photo', 'photoOut', 'recorded', 'shelf', 'story', 'storyKeep', 'takes', 'voiceSample', 'voices']; // sorted
export const erase = (key) => run('readwrite', (s) => {
  if (key) return s.delete(key);
  s.delete(IDBKeyRange.upperBound(KEPT[0], true));
  KEPT.slice(1).forEach((next, i) => s.delete(IDBKeyRange.bound(KEPT[i], next, true, true)));
  return s.delete(IDBKeyRange.lowerBound(KEPT.at(-1), true));
});
// Everything that erase() would remove, to go on from this point later.
export async function snapshot() {
  const keys = (await run('readonly', (s) => s.getAllKeys())).filter((k) => !KEPT.includes(k));
  return Promise.all(keys.map(async (k) => [k, await read(k)]));
}
export async function restore(entries) {
  await erase();
  for (const [key, value] of entries) await write(key, value);
}
