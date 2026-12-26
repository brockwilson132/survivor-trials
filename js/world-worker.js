// Grows the next forest off the main thread.
import { makeMap, buffers } from './world-make.js';
onmessage = e => { const { seed, arena } = e.data; try { const map = makeMap(seed, { arena }); postMessage({ seed, map }, buffers(map)); } catch (err) { postMessage({ seed, error: err.stack || String(err) }); } };
