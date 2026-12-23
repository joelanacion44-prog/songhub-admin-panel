// A finished video is written straight to the storage of the device, so that a long one does not fill the memory.
const START = 'export-';
const OLD = 12 * 3600e3;

async function tidy(folder) {
  const now = Date.now();
  for await (const name of folder.keys()) {
    const made = name.startsWith(START) ? Number(name.slice(START.length).split('-')[0]) : now;
    if (now - made > OLD) await folder.removeEntry(name).catch(() => {}); // another page may still be writing it
  }
}

// Returns { stream, done, drop }, or null when this browser cannot do it or the storage is nearly full.
export async function openDisk(bytes) {
  try {
    const folder = await navigator.storage.getDirectory();
    await tidy(folder);
    const { quota = 0, usage = 0 } = await navigator.storage.estimate();
    if (quota - usage < bytes * 1.5 + 50e6) return null;
    const name = `${START}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp4`;
    const file = await folder.getFileHandle(name, { create: true });
    const drop = () => folder.removeEntry(name).catch(() => {});
    try {
      return { stream: await file.createWritable(), done: () => file.getFile(), drop };
    } catch (error) { await drop(); throw error; }
  } catch (error) { console.info('The video stays in memory:', error); return null; }
}
