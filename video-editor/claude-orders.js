// What Claude has ordered in a chat, taken up by a page of the bots that is open. One small file is read: when the page opens, when the owner comes back to it, and every three minutes.
const EVERY = 3 * 60e3; const LEAST = 25e3;
// ask(values): the box of the site; free(): whether this page may start something now; go(order): { id, title }.
export function watchOrders({ ask, free, go }) {
  let last = 0; let asking = false;
  async function look(force = false) {
    if (asking || document.hidden || !free() || (!force && Date.now() - last < LEAST)) return;
    asking = true; last = Date.now();
    try { const { orders } = await ask({ action: 'orders' }); if (orders?.length && free()) await go(orders[0]); } catch (error) { console.warn(error); }
    asking = false;
  }
  addEventListener('focus', () => look()); document.addEventListener('visibilitychange', () => look()); setInterval(() => look(), EVERY); look(true);
  return { look };
}
