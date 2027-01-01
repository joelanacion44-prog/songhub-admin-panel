/* global registerProcessor, AudioWorkletProcessor */
// Hands the sound of the microphone on in pieces, without a gap. Nothing is kept.
registerProcessor('claps', class extends AudioWorkletProcessor {
  constructor() { super(); this.piece = new Float32Array(1024); this.at = 0; }
  process([[channel]]) { if (channel) for (const v of channel) { this.piece[this.at++] = v; if (this.at === 1024) { this.port.postMessage(this.piece.slice()); this.at = 0; } } return true; }
});
