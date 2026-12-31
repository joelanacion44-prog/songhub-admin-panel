// Long work beside a page that still answers: a turn for the page between two pieces of work, and waiting for the graphics chip without standing still.
const door = typeof MessageChannel === 'undefined' ? null : new MessageChannel(); const waiting = []; if (door) { door.port1.onmessage = () => waiting.shift()?.(); door.port1.unref?.(); }
// Not a timer: those are slow in a tab that is not shown.
export const turn = () => new Promise((resolve) => { if (!door) { setTimeout(resolve); return; } waiting.push(resolve); door.port2.postMessage(0); });
// Gives rest(): the page gets a turn when the work has lasted longer than ms. Taps and pictures of the page come in between.
export function pacer(ms = 14) { let since = performance.now(); return async () => { if (performance.now() - since < ms) return; await turn(); since = performance.now(); }; }
// Resolves when the chip has done all that was asked of it. The page goes on meanwhile; without this the next drawImage would hold everything up.
const PATIENCE = 6000;
export async function drawn(gl) {
  const mark = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!mark) return; gl.flush(); const began = performance.now();
  await turn(); while (!gl.isContextLost() && gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - began < PATIENCE) { if (document.hidden) await turn(); else await new Promise((resolve) => { setTimeout(resolve, 2); }); }
  gl.deleteSync(mark);
}
