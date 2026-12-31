// The helper of nature.js: computes the surfaces beside the page, so that the page does not stand still.
import { pixelsOf } from './nature.js';
onmessage = ({ data }) => { for (const name of data) { const pixels = pixelsOf(name); postMessage([name, pixels], [pixels.buffer]); } };
