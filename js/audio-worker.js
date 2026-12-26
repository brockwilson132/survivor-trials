// Computes sounds off the main thread so the headset never drops a frame for them.
import { renderSound, renderLoop } from './audio-synth.js';
onmessage = e => { const { name, i, loop } = e.data, d = loop ? renderLoop(name) : renderSound(name); postMessage({ name, i, loop, d }, [d.buffer]); };
